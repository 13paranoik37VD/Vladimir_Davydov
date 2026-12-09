
 function iceRemoteData0528(a,o,audit,refs,ep){
  const i=iceInput0528(o),projectors=i.ps.map(p=>{const r=audit.projectors.filter(r=>r.name===p.name.toLowerCase()&&!r.error);if(r.length!==1||!r[0].uid||!r[0].resolution||r[0].resolution.some((x,k)=>x!==[p.pxW,p.pxH][k]))throw Error('Live projector/raster differs: '+p.name);
   const pts=a.result.points.filter(t=>t.projectors.includes(p.name)).map(t=>{const ref=refs.find(r=>r.name===iceName0528(o.name)+'_'+t.id),uv=iceM0528.raster(a.result.frame,p,t.local);if(!ref||!uv)throw Error('Point is not mapped: '+t.id);return {id:t.id,name:ref.name,uid:ref.uid,guess:[Math.round(uv[0]*(p.pxW-1)),Math.round(uv[1]*(p.pxH-1))],world:t.world}});
   return {name:p.name,uid:r[0].uid,resolution:r[0].resolution,points:pts}
  });
  return {version:'0.5.28',name:o.name,identity:audit.identity,host:ep.host,port:ep.port,projectors}
 }
 function iceRemoteClient0528(plan){
  const $=id=>document.getElementById(id),status=s=>{$('status').textContent=String(s)},num=id=>Number($(id).value);
  let live=null,busy=false,armed=false,selected=null;
  $('title').textContent=plan.name+' · Ice QuickCal';$('identity').textContent=plan.identity.join(' / ');$('host').value=plan.host;$('port').value=plan.port;
  for(const p of plan.projectors){const op=document.createElement('option');op.value=p.uid;op.textContent=p.name;$('pj').append(op)}
  const pj=()=>plan.projectors.find(p=>p.uid===$('pj').value),point=()=>pj()?.points.find(p=>p.uid===$('pt').value);
  function base(){const h=$('host').value.trim(),p=num('port');if(!/^\d{1,3}(\.\d{1,3}){3}$/.test(h)||h.split('.').some(n=>+n>255)||!Number.isInteger(p)||p<1||p>65535)throw Error('Invalid Director IPv4 / port');return 'http://'+h+':'+p}
  async function api(path,body){
   const url=base()+path,controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
   try{const r=await fetch(url,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',redirect:'error',signal:controller.signal});
    if(!r.ok)throw Error('HTTP '+r.status);const v=await r.json();if(v.status?.code!==0)throw Error('Designer API: '+JSON.stringify(v.status||v));return v
   }finally{clearTimeout(timer)}
  }
  async function py(script){
   const v=await api('/api/session/python/execute',{script});let a=v.returnValue??v.result?.returnValue??v.result;
   for(let i=0;i<4;i++){if(typeof a==='string'){try{a=JSON.parse(a);continue}catch{break}}if(a&&typeof a==='object'&&a.result&&!a.identity&&!a.ok){a=a.result;continue}break}
   if(!a||typeof a!=='object')throw Error('Python result unavailable: '+JSON.stringify(v).slice(0,200));return a
  }
  const auditScript=[
   'import d3, json',
   'st=state.stage',
   'rows=[]',
   'for p in st.projectors:',
   '    r={"uid":str(p.uid),"resolution":[float(p.resolution.x),float(p.resolution.y)],"points":[]}',
   '    try:',
   '        for cp in p.config._points:',
   '            ps=list(cp.singlePosePoints)',
   '            a={"uid":str(cp.point.uid),"poses":len(ps)}',
   '            if len(ps)==1: a["pixel"]=[float(ps[0].rasterPos.x),float(ps[0].rasterPos.y)]',
   '            r["points"].append(a)',
   '    except Exception as e: r["error"]=str(e)',
   '    rows.append(r)',
   'return json.dumps({"identity":[str(state.projectName),str(st.path),str(st.uid)],"projectors":rows})'
  ].join('\n');
  async function verify(){
   const ss=await api('/api/session/status/session');if(ss.result?.isRunningSolo!==true)throw Error('Writes require Solo. Remote locked.');
   const v=await py(auditScript);if(JSON.stringify(v.identity)!==JSON.stringify(plan.identity))throw Error('Wrong Designer project / Stage; write blocked');
   const p=pj(),r=v.projectors.filter(q=>q.uid===p?.uid&&!q.error);if(r.length!==1||JSON.stringify(r[0].resolution)!==JSON.stringify(p.resolution))throw Error('Projector identity or raster changed');
   const refs=await api('/api/session/quickcal/referencepoints');if(!Array.isArray(refs.result)||!p.points.every(t=>refs.result.some(q=>String(q.uid)===t.uid)))throw Error('Reference points missing; reload calibration plan');
   live=v;return r[0]
  }
  function showPoint(){
   const p=pj(),t=point(),r=live?.projectors?.find(q=>q.uid===p?.uid),m=r?.points?.find(q=>q.uid===t?.uid&&q.poses===1&&q.pixel);
   selected=t?.uid||null;const a=m?.pixel||t?.guess||[0,0];$('x').value=Math.round(a[0]);$('y').value=Math.round(a[1]);$('position').textContent=m?'Read from single-pose QuickCal':'Design estimate only — visually verify first';$('world').textContent=t?t.world.map(x=>Number(x).toFixed(3)).join(' / ')+' m':'—';paint()
  }
  function fillPoints(){const p=pj();$('pt').replaceChildren();for(const t of p?.points||[]){const o=document.createElement('option');o.value=t.uid;o.textContent=t.id+' · '+t.name;$('pt').append(o)}showPoint()}
  function paint(){const p=pj(),x=num('x'),y=num('y'),c=$('raster'),g=c.getContext('2d'),w=c.width,h=c.height;g.fillStyle='#142333';g.fillRect(0,0,w,h);g.strokeStyle='#395669';g.lineWidth=1;for(let i=1;i<8;i++){g.beginPath();g.moveTo(i*w/8,0);g.lineTo(i*w/8,h);g.moveTo(0,i*h/8);g.lineTo(w,i*h/8);g.stroke()}if(!p||!Number.isFinite(x)||!Number.isFinite(y))return;const a=x/(p.resolution[0]-1)*w,b=y/(p.resolution[1]-1)*h;g.strokeStyle='#ffd07c';g.lineWidth=2;g.beginPath();g.moveTo(a-18,b);g.lineTo(a+18,b);g.moveTo(a,b-18);g.lineTo(a,b+18);g.stroke();g.beginPath();g.arc(a,b,10,0,Math.PI*2);g.stroke()}
  function enable(){for(const b of document.querySelectorAll('button[data-write]'))b.disabled=busy||!armed;for(const b of document.querySelectorAll('button:not([data-write])'))b.disabled=busy;$('arm').disabled=busy}
  function task(fn){return async()=>{if(busy)return;busy=true;enable();try{await fn()}catch(e){armed=false;$('arm').checked=false;status('STOP: '+(e.message||e)+' — reconnect / check Designer before retry')}finally{busy=false;enable()}}}
  async function read(){const r=await verify();showPoint();const p=pj(),a=await api('/api/session/quickcal/projectorcalibration?uid='+encodeURIComponent(p.uid));$('stats').textContent=JSON.stringify(a.info||a.result||{},null,2);status('Connected. '+p.name+' / '+r.points.length+' stored points.')}
  async function apply(dx=0,dy=0){
   if(!armed||!point()||selected!==point().uid)throw Error('Select point and arm writes');
   const p=pj(),t=point(),x=Math.round(num('x')+dx),y=Math.round(num('y')+dy);
   if(![x,y].every(Number.isFinite)||x<0||y<0||x>=p.resolution[0]||y>=p.resolution[1])throw Error('Outside native raster');
   const before=await verify();if(p.uid!==pj()?.uid||t.uid!==point()?.uid)throw Error('Selection changed');
   const existing=before.points.find(q=>q.uid===t.uid);if(existing&&existing.poses>1)throw Error('Multi-pose calibration is not supported by this controller');
   await api('/api/session/quickcal/lineupcurrentpose',{projector:{uid:p.uid,name:p.name},referencePoint:{uid:t.uid,name:t.name},position:{x,y}});
   const after=await verify(),q=after.points.find(r=>r.uid===t.uid&&r.poses===1&&r.pixel);
   if(!q||Math.hypot(q.pixel[0]-x,q.pixel[1]-y)>1.5)throw Error('Lineup readback differs — do not repeat blindly');
   $('x').value=Math.round(q.pixel[0]);$('y').value=Math.round(q.pixel[1]);$('position').textContent='Confirmed in Designer · visually align to real '+t.id;paint();status('Lineup saved: '+p.name+' / '+t.id+' = '+x+', '+y+' px');
  }
  async function mode(on){
   if(!armed)throw Error('Arm writes first');await verify();const p=pj();
   if(!confirm((on?'Open QuickCal output for ':'Return to content for ')+p.name+'?'))return;
   const script=[
    'import d3, json',
    'st=state.stage',
    'assert [str(state.projectName),str(st.path),str(st.uid)]==json.loads('+JSON.stringify(JSON.stringify(plan.identity))+')',
    'a=[p for p in st.projectors if str(p.uid)=='+JSON.stringify(p.uid)+']',
    'assert len(a)==1',
    'd3.state.activeEditorMan.sendActiveGuiEditor(a[0].config,'+(on?'True':'False')+')',
    'return json.dumps({"ok":True})'
   ].join('\n');
   const r=await py(script);if(r.ok!==true)throw Error('Output mode not confirmed');status((on?'Requested QuickCal editor':'Requested normal content')+' — verify the physical output.');
  }
  $('connect').onclick=task(read);$('pj').onchange=()=>{armed=false;$('arm').checked=false;fillPoints();enable()};$('pt').onchange=showPoint;$('x').oninput=paint;$('y').oninput=paint;
  for(const id of ['host','port'])$(id).onchange=()=>{armed=false;live=null;$('arm').checked=false;showPoint();enable()};
  $('arm').onchange=()=>{armed=$('arm').checked&&!!live;if(!armed)$('arm').checked=false;enable();status(armed?'WRITE ENABLED: every nudge changes QuickCal. Setup only, one operator.':'Read only.')}
  $('send').onclick=task(async()=>{if(!confirm('Send this pixel as a QuickCal lineup for '+point()?.id+'? It is not a measured point until you visually align it.'))return;await apply()});
  for(const [id,dx,dy] of [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]])$(id).onclick=task(()=>apply(dx*num('step'),dy*num('step')));
  $('lineup').onclick=task(()=>mode(true));$('content').onclick=task(()=>mode(false));
  $('prev').onclick=()=>{const s=$('pt');s.selectedIndex=Math.max(0,s.selectedIndex-1);showPoint()};$('next').onclick=()=>{const s=$('pt');s.selectedIndex=Math.min(s.options.length-1,s.selectedIndex+1);showPoint()};
  fillPoints();enable();status('Connect to the isolated Designer network. Open only during setup. If CORS / Python is unavailable, use Designer QuickCal UI.');
 }
 function iceRemoteHTML0528(data){
  const p=JSON.stringify(data).replace(/</g,'\\u003c');
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="disguise-plugin-window-size" content="700,850"><title>Ice QuickCal Remote</title><style>body{font:16px system-ui;background:#111b26;color:#e5edf5;margin:0;padding:16px;max-width:760px;margin:auto}h1{font-size:23px;margin:0}section{border:1px solid #35495b;border-radius:12px;padding:12px;margin:10px 0}label{display:block;color:#a6bbc9;font-size:13px;margin:7px 0}button,input,select{font:inherit;color:#edf5ff;background:#263849;border:1px solid #5b778a;border-radius:8px;padding:11px;max-width:100%;box-sizing:border-box}input,select{width:100%}input[type=checkbox]{width:auto}button{touch-action:manipulation;min-height:44px}button:disabled{opacity:.35}button[data-write]{border-color:#d69955}.row{display:flex;gap:8px;align-items:center}.row>*{flex:1;min-width:0}.arrows{display:grid;grid-template-columns:repeat(3,70px);gap:8px;justify-content:center}canvas{width:100%;background:#142333;border-radius:6px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}.note{font-size:13px;color:#b1c3cf}</style></head><body><h1 id="title"></h1><p id="identity" class="note"></p><section><div class="row"><label>Director IPv4<input id="host"></label><label>Port<input type="number" id="port"></label></div><button id="connect">Connect / refresh (read only)</button><label><input id="arm" type="checkbox"> Enable live QuickCal writes (Solo only)</label></section><section><label>Projector<select id="pj"></select></label><div class="row"><button id="prev">◀</button><label>Reference point<select id="pt"></select></label><button id="next">▶</button></div><p id="world" class="note"></p><p id="position" class="note"></p><canvas id="raster" width="480" height="270"></canvas><div class="row"><label>X pixel<input id="x" type="number"></label><label>Y pixel<input id="y" type="number"></label></div><button data-write id="send">Send position / lineup</button><label>Step<select id="step"><option>1</option><option selected>5</option><option>10</option><option>25</option></select></label><div class="arrows"><span></span><button data-write id="up">↑</button><span></span><button data-write id="left">←</button><button data-write id="down">↓</button><button data-write id="right">→</button></div></section><section><div class="row"><button data-write id="lineup">QuickCal mode</button><button data-write id="content">Content mode</button></div><p class="note">Output mode uses Designer GUI editor API; verify actual output. Never use on a live show. Move real light to the numbered physical marker, not to the raster preview.</p></section><section><pre id="status"></pre><pre id="stats"></pre></section><script>('+iceRemoteClient0528.toString()+')('+p+');</scr'+'ipt></body></html>'
 }
