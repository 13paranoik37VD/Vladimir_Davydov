
 function iceRemoteData0528(a,o,audit,refs,ep){
  const i=iceInput0528(o),projectors=i.ps.map(p=>{const r=audit.projectors.filter(r=>r.name===p.name.toLowerCase()&&!r.error);if(r.length!==1||!r[0].uid||!r[0].resolution||r[0].resolution.some((x,k)=>x!==[p.pxW,p.pxH][k]))throw Error('Live projector/raster differs: '+p.name);
   const pts=a.result.points.filter(t=>t.projectors.includes(p.name)).map(t=>{const ref=refs.find(r=>r.name===iceName0528(o.name)+'_'+t.id),uv=iceM0528.raster(a.result.frame,p,t.local);if(!ref||!uv)throw Error('Point is not mapped: '+t.id);return {id:t.id,name:ref.name,uid:ref.uid,guess:[Math.round(uv[0]*(p.pxW-1)),Math.round(uv[1]*(p.pxH-1))],world:t.world}});
   return {name:p.name,uid:r[0].uid,resolution:r[0].resolution,points:pts}
  });
  const parents=[...new Set(refs.map(t=>audit.references.find(r=>r.uid===t.uid)?.parent))];if(parents.length!==1||!parents[0])throw Error('Reference parent mismatch — repeat Read calibration');return {version:'0.5.32',name:o.name,surfaceUid:parents[0],identity:audit.identity,host:ep.host,port:ep.port,projectors}
 }
 function iceRemoteClient0528(plan){
  const $=id=>document.getElementById(id),status=s=>{$('status').textContent=String(s)},num=id=>Number($(id).value);
  let live=null,busy=false,armed=false,selected=null,zoom=1,pan=[.5,.5],drag=null,staged=false;const fingers=new Map();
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
   '        r["canMethod"]=hasattr(p.config,"calibMethod") and hasattr(p.config,"fixThrowRatio") and hasattr(d3,"CalibMethod") and hasattr(d3.CalibMethod,"IterLM") and hasattr(d3.CalibMethod,"Auto")',
   '        for cp in p.config._points:',
   '            ps=list(cp.singlePosePoints)',
   '            a={"uid":str(cp.point.uid),"poses":len(ps)}',
   '            if len(ps)==1: a["pixel"]=[float(ps[0].rasterPos.x),float(ps[0].rasterPos.y)]',
   '            r["points"].append(a)',
   '    except Exception as e: r["error"]=str(e)',
   '    rows.append(r)',
   'refs=[]',
   'for t in st.stageReferencePoints.allPoints():',
   '    w=t.worldPos; par=t.trueParent',
   '    refs.append({"uid":str(t.uid),"world":[float(w.x),float(w.y),float(w.z)],"parent":str(par.uid) if par is not None else ""})',
   'return json.dumps({"identity":[str(state.projectName),str(st.path),str(st.uid)],"projectors":rows,"references":refs})'
  ].join('\n');
  async function verify(){
   const ss=await api('/api/session/status/session');if(ss.result?.isRunningSolo!==true)throw Error('Writes require Solo. Remote locked.');
   const v=await py(auditScript);if(JSON.stringify(v.identity)!==JSON.stringify(plan.identity))throw Error('Wrong Designer project / Stage; write blocked');
   const p=pj(),r=v.projectors.filter(q=>q.uid===p?.uid&&!q.error);if(r.length!==1||JSON.stringify(r[0].resolution)!==JSON.stringify(p.resolution))throw Error('Projector identity or raster changed');
   const refs=await api('/api/session/quickcal/referencepoints');if(!Array.isArray(refs.result)||!p.points.every(t=>refs.result.some(q=>String(q.uid)===t.uid)))throw Error('Reference points missing; reload calibration plan');
   if(!plan.surfaceUid||!Array.isArray(v.references)||!p.points.every(t=>{const a=v.references.filter(q=>q.uid===t.uid);return a.length===1&&a[0].parent===plan.surfaceUid&&Array.isArray(a[0].world)&&a[0].world.length===3&&a[0].world.every((x,i)=>Number.isFinite(x)&&Math.abs(x-t.world[i])<=.001)}))throw Error('Reference world coordinates or parent changed; writes blocked');
   live=v;progress();return r[0]
  }
  function progress(){for(const op of $('pj').options){const p=plan.projectors.find(x=>x.uid===op.value),r=live?.projectors?.find(x=>x.uid===p?.uid);const n=p?.points.filter(t=>r?.points?.some(q=>q.uid===t.uid&&q.poses===1&&q.pixel)).length||0;op.textContent=p.name+' · '+(r?n:'?')+'/'+p.points.length}const p=pj(),r=live?.projectors?.find(x=>x.uid===p?.uid);for(const op of $('pt').options){const t=p?.points.find(t=>t.uid===op.value);op.textContent=(r?.points?.some(q=>q.uid===t?.uid&&q.poses===1&&q.pixel)?'✓ ': '○ ')+t.id+' · '+t.name}const total=plan.projectors.reduce((n,p)=>n+p.points.length,0);let done=0,complete=0,known=0;for(const p of plan.projectors){const r=live?.projectors?.filter(x=>x.uid===p.uid&&!x.error)||[];if(r.length!==1||JSON.stringify(r[0].resolution)!==JSON.stringify(p.resolution)||!Array.isArray(r[0].points))continue;const valid=p.points.every(t=>{const a=live.references?.filter(q=>q.uid===t.uid)||[];return a.length===1&&a[0].parent===plan.surfaceUid&&a[0].world?.length===3&&a[0].world.every((x,i)=>Number.isFinite(x)&&Math.abs(x-t.world[i])<=.001)});if(!valid)continue;known++;const count=p.points.filter(t=>r[0].points.some(q=>q.uid===t.uid&&q.poses===1&&Array.isArray(q.pixel)&&q.pixel.length===2&&q.pixel.every(Number.isFinite))).length;done+=count;if(count===p.points.length)complete++}$('progress').textContent=(live?'Group: '+complete+'/'+plan.projectors.length+' PJ · '+done+'/'+total+' stored lineups · '+known+' verified PJ. ':'Group: not connected. ')+'Stored lineups only — verify physical alignment';}
  function showPoint(){
   const p=pj(),t=point(),r=live?.projectors?.find(q=>q.uid===p?.uid),m=r?.points?.find(q=>q.uid===t?.uid&&q.poses===1&&q.pixel);
   selected=t?.uid||null;staged=false;const a=m?.pixel||t?.guess||[0,0];$('x').value=Math.round(a[0]);$('y').value=Math.round(a[1]);$('position').textContent=m?'Read from single-pose QuickCal':'Design estimate only — visually verify first';$('world').textContent=t?t.world.map(x=>Number(x).toFixed(3)).join(' / ')+' m':'—';if(p){pan=[a[0]/Math.max(1,p.resolution[0]-1),a[1]/Math.max(1,p.resolution[1]-1)];clampPan()}progress();paint()
  }
  function fillPoints(){const p=pj();$('pt').replaceChildren();for(const t of p?.points||[]){const o=document.createElement('option');o.value=t.uid;o.textContent=t.id+' · '+t.name;$('pt').append(o)}showPoint()}

  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function clampPan(){const m=.5/zoom;pan=pan.map(v=>clamp(v,m,1-m))}
  function setZoom(z){zoom=clamp(z,1,8);clampPan();$('zoom').value=String(zoom);$('zoomLabel').textContent=zoom.toFixed(1)+'×';paint()}
  function screen(u,v){return [(u-pan[0])*zoom+.5,(v-pan[1])*zoom+.5]}
  function rasterAt(x,y){return [clamp((x-.5)/zoom+pan[0],0,1),clamp((y-.5)/zoom+pan[1],0,1)]}
  function pointer(e){const b=$('raster').getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]}
  function paint(){const p=pj(),x=num('x'),y=num('y'),c=$('raster'),g=c.getContext('2d'),w=c.width,h=c.height;g.fillStyle='#142333';g.fillRect(0,0,w,h);g.strokeStyle='#395669';g.lineWidth=1;
   for(let i=0;i<=16;i++){const a=screen(i/16,i/16);g.beginPath();g.moveTo(a[0]*w,0);g.lineTo(a[0]*w,h);g.moveTo(0,a[1]*h);g.lineTo(w,a[1]*h);g.stroke()}
   if(!p||!Number.isFinite(x)||!Number.isFinite(y))return;
   const r=live?.projectors?.find(q=>q.uid===p.uid);
   for(const t of p.points){if(t.uid===point()?.uid)continue;const m=r?.points?.find(q=>q.uid===t.uid&&q.poses===1&&q.pixel);const a=m?.pixel||t.guess,[u,v]=screen(a[0]/Math.max(1,p.resolution[0]-1),a[1]/Math.max(1,p.resolution[1]-1));g.fillStyle=m?'#69dcad':'#7295ae';g.beginPath();g.arc(u*w,v*h,4,0,Math.PI*2);g.fill();g.font='12px system-ui';g.fillText(t.id,u*w+6,v*h-5)}
   const [u,v]=screen(x/Math.max(1,p.resolution[0]-1),y/Math.max(1,p.resolution[1]-1)),a=u*w,b=v*h;g.strokeStyle=staged?'#fff':'#ffd07c';g.lineWidth=2;g.beginPath();g.moveTo(a-18,b);g.lineTo(a+18,b);g.moveTo(a,b-18);g.lineTo(a,b+18);g.stroke();g.beginPath();g.arc(a,b,10,0,Math.PI*2);g.stroke()}
  function previewAt(q){const p=pj();if(!p)return;const [x,y]=rasterAt(...q);$('x').value=Math.round(x*(p.resolution[0]-1));$('y').value=Math.round(y*(p.resolution[1]-1));staged=true;$('position').textContent='Preview — release to write / Send to confirm';paint()}
  const canvas=$('raster');
  function pinch(){const [a,b]=[...fingers.values()];return {d:Math.max(.001,Math.hypot(a[0]-b[0],a[1]-b[1])),mid:[(a[0]+b[0])/2,(a[1]+b[1])/2]}}
  canvas.addEventListener('pointerdown',e=>{if(busy)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);const q=pointer(e);fingers.set(e.pointerId,q);
   if(fingers.size===2){if(drag?.kind==='move'){ $('x').value=drag.old[0];$('y').value=drag.old[1];staged=false;}const k=pinch();drag={kind:'pinch',z:zoom,d:k.d,anchor:rasterAt(...k.mid)};paint();return}
   if(fingers.size!==1)return;drag={kind:armed&&point()?'move':'pan',pj:pj()?.uid,pt:point()?.uid,old:[num('x'),num('y')],start:q,pan:pan.slice(),moved:false};});
  canvas.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId)||!drag)return;e.preventDefault();const q=pointer(e);fingers.set(e.pointerId,q);
   if(drag.kind==='pinch'&&fingers.size===2){const k=pinch();zoom=clamp(drag.z*k.d/drag.d,1,8);pan=drag.anchor.map((v,i)=>v-(k.mid[i]-.5)/zoom);setZoom(zoom);return}
   if(fingers.size!==1||drag.kind==='pinch')return;
   if(Math.hypot(q[0]-drag.start[0],q[1]-drag.start[1])>.008)drag.moved=true;
   if(drag.kind==='move'&&drag.moved)previewAt(q);
   if(drag.kind==='pan'){pan=drag.pan.map((v,i)=>v-(q[i]-drag.start[i])/zoom);clampPan();paint()}});
  function endPointer(e,cancel=false){if(!fingers.has(e.pointerId))return;const d=drag;fingers.delete(e.pointerId);if(fingers.size)return;drag=null;
   if(d?.kind==='move'&&cancel){$('x').value=d.old[0];$('y').value=d.old[1];staged=false;paint();return}
   if(d?.kind==='move'&&d.moved&&armed&&staged){if(d.pj!==pj()?.uid||d.pt!==point()?.uid){showPoint();status('Selection changed — gesture discarded');return}task(async()=>{await apply()})()}}
  canvas.addEventListener('pointerup',e=>endPointer(e));canvas.addEventListener('pointercancel',e=>endPointer(e,true));canvas.addEventListener('lostpointercapture',e=>endPointer(e,true));
  $('zoom').oninput=()=>setZoom(Number($('zoom').value));$('zoomReset').onclick=()=>{zoom=1;pan=[.5,.5];setZoom(1)};$('recenter').onclick=()=>{const p=pj();if(p){pan=[num('x')/Math.max(1,p.resolution[0]-1),num('y')/Math.max(1,p.resolution[1]-1)];clampPan();paint()}};
  $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else status('Fullscreen API not available; use browser full-screen / landscape')}catch(e){status(e.message)}};
  function enable(){for(const b of document.querySelectorAll('button[data-write]'))b.disabled=busy||!armed;for(const b of document.querySelectorAll('button:not([data-write])'))b.disabled=busy;$('arm').disabled=busy;$('setMethod').disabled=busy||!armed||live?.projectors?.find(q=>q.uid===pj()?.uid)?.canMethod!==true;for(const id of ['pj','pt','host','port','x','y','step','method'])$(id).disabled=busy}
  function task(fn){return async()=>{if(busy)return;busy=true;enable();try{await fn()}catch(e){armed=false;$('arm').checked=false;status('STOP: '+(e.message||e)+' — reconnect / check Designer before retry')}finally{busy=false;enable()}}}
  async function read(){let version='unknown';try{const v=(await api('/api/session/status/project')).result?.version;if(v)version='r'+[v.major,v.minor,v.hotfix].join('.')}catch{}$('version').textContent='Designer '+version;const r=await verify();showPoint();const p=pj();let a={};try{a=await api('/api/session/quickcal/projectorcalibration?uid='+encodeURIComponent(p.uid))}catch(e){a={info:{warning:'Calibration summary API unavailable: '+e.message}}}$('stats').textContent=JSON.stringify(a.info||a.result||{},null,2);$('methodInfo').textContent='Selected: '+(a.info?.selectedCalibrationMethod||'unknown')+' · Used: '+(a.info?.usedCalibrationMethod||'unknown')+' · Fixed optics: '+String(a.info?.fixedThrowRatio??'unknown');status('Connected. '+p.name+' / '+r.points.length+' stored points.')}
  async function apply(dx=0,dy=0){
   if(!armed||!point()||selected!==point().uid)throw Error('Select point and arm writes');
   const p=pj(),t=point(),x=Math.round(num('x')+dx),y=Math.round(num('y')+dy);
   if(![x,y].every(Number.isFinite)||x<0||y<0||x>=p.resolution[0]||y>=p.resolution[1])throw Error('Outside native raster');
   const before=await verify();if(p.uid!==pj()?.uid||t.uid!==point()?.uid)throw Error('Selection changed');
   const existing=before.points.find(q=>q.uid===t.uid);if(existing&&existing.poses>1)throw Error('Multi-pose calibration is not supported by this controller');
   await api('/api/session/quickcal/lineupcurrentpose',{projector:{uid:p.uid,name:p.name},referencePoint:{uid:t.uid,name:t.name},position:{x,y}});
   const after=await verify(),q=after.points.find(r=>r.uid===t.uid&&r.poses===1&&r.pixel);
   if(!q||Math.hypot(q.pixel[0]-x,q.pixel[1]-y)>1.5)throw Error('Lineup readback differs — do not repeat blindly');
   staged=false;$('x').value=Math.round(q.pixel[0]);$('y').value=Math.round(q.pixel[1]);$('position').textContent='Confirmed in Designer · visually align to real '+t.id;paint();status('Lineup saved: '+p.name+' / '+t.id+' = '+x+', '+y+' px');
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

  async function setMethod(){
   if(!armed)throw Error('Enable writes first');const p=pj(),before=await verify(),m=$('method').value;if(before.canMethod!==true)throw Error('Method API unavailable; use Designer UI');
   if(before.points.some(q=>q.poses>0))throw Error('Existing lineups preserved. Change method manually in Designer if needed, or test on a fresh projector.');
   if(!['IterLM','Auto'].includes(m)||!confirm('Set '+m+(m==='IterLM'?' with fixed throw ratio/lens shift':' with automatic optics')+' for '+p.name+'? Verify actual lens settings first.'))return;
   const script=[
    'import d3, json',
    'st=state.stage',
    'assert [str(state.projectName),str(st.path),str(st.uid)]==json.loads('+JSON.stringify(JSON.stringify(plan.identity))+')',
    'a=[p for p in st.projectors if str(p.uid)=='+JSON.stringify(p.uid)+']',
    'assert len(a)==1',
    'c=a[0].config',
    'assert not any(len(list(cp.singlePosePoints)) for cp in c._points)',
    'assert hasattr(c,"calibMethod") and hasattr(c,"fixThrowRatio") and hasattr(d3,"CalibMethod")',
    'old=c.calibMethod; oldfix=c.fixThrowRatio',
    'wanted=getattr(d3.CalibMethod,'+JSON.stringify(m)+')',
    'fixed='+(m==='IterLM'?'True':'False'),
    'try:',
    '    c.calibMethod=wanted; c.fixThrowRatio=fixed',
    '    assert int(c.calibMethod)==int(wanted) and bool(c.fixThrowRatio)==fixed',
    '    c.saveOnDelete()',
    'except Exception:',
    '    c.calibMethod=old; c.fixThrowRatio=oldfix; c.saveOnDelete()',
    '    raise',
    'return json.dumps({"ok":True,"method":str(c.calibMethod),"fixed":bool(c.fixThrowRatio)})'
   ].join('\n');
   const r=await py(script);if(r.ok!==true)throw Error('Method change not confirmed');await read();status('Method confirmed: '+r.method+' · fixed optics '+r.fixed);
  }
  $('setMethod').onclick=task(setMethod);

  $('connect').onclick=task(read);$('pj').onchange=()=>{armed=false;$('arm').checked=false;fillPoints();enable()};$('pt').onchange=showPoint;for(const [id,d] of [['prevPJ0532',-1],['nextPJ0532',1]]){const b=$(id);if(b)b.onclick=()=>{if(busy)return;const s=$('pj');s.selectedIndex=Math.max(0,Math.min(s.options.length-1,s.selectedIndex+d));s.onchange()}}$('x').oninput=paint;$('y').oninput=paint;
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
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="disguise-plugin-window-size" content="700,850"><title>Ice QuickCal Remote</title><style>body{font:16px system-ui;background:#111b26;color:#e5edf5;margin:0;padding:16px;max-width:760px;margin:auto}h1{font-size:23px;margin:0}section{border:1px solid #35495b;border-radius:12px;padding:12px;margin:10px 0}label{display:block;color:#a6bbc9;font-size:13px;margin:7px 0}button,input,select{font:inherit;color:#edf5ff;background:#263849;border:1px solid #5b778a;border-radius:8px;padding:11px;max-width:100%;box-sizing:border-box}input,select{width:100%}input[type=checkbox]{width:auto}button{touch-action:manipulation;min-height:44px}button:disabled{opacity:.35}button[data-write]{border-color:#d69955}.row{display:flex;gap:8px;align-items:center}.row>*{flex:1;min-width:0}.arrows{display:grid;grid-template-columns:repeat(3,70px);gap:8px;justify-content:center}canvas{width:100%;height:auto;max-height:42dvh;aspect-ratio:16/10;display:block;background:#142333;border-radius:6px;touch-action:none;user-select:none}body{max-width:1100px;padding:8px}section{margin:5px 0;padding:8px}.arrows{grid-template-columns:repeat(3,minmax(54px,90px))}.compact{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:center}@media(max-width:600px){.compact{grid-template-columns:1fr}canvas{max-height:37dvh}}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}.note{font-size:13px;color:#b1c3cf}</style></head><body><div class="row"><h1 id="title"></h1><button id="fullscreen">Full screen</button></div><p id="version" class="note">Designer version unknown</p><details open><summary>Connection / safety</summary><p id="identity" class="note"></p><div class="row"><label>Director IPv4<input id="host"></label><label>Port<input type="number" id="port"></label></div><button id="connect">Connect / refresh (read only)</button><label><input id="arm" type="checkbox"> Enable live QuickCal writes (Solo only)</label></details><section><label>Projector<div class="row"><button id="prevPJ0532" aria-label="Previous projector">◀ PJ</button><select id="pj"></select><button id="nextPJ0532" aria-label="Next projector">PJ ▶</button></div></label><div class="row"><button id="prev">◀</button><label>Reference point<select id="pt"></select></label><button id="next">▶</button></div><p id="progress" class="note"></p><p id="world" class="note"></p><p id="position" class="note"></p><canvas id="raster" width="800" height="500"></canvas><div class="row"><label>Zoom <span id="zoomLabel">1×</span><input id="zoom" type="range" min="1" max="8" step="0.1" value="1"></label><button id="recenter">Center point</button><button id="zoomReset">Fit</button></div><div class="compact"><div class="row"><label>X pixel<input id="x" type="number"></label><label>Y pixel<input id="y" type="number"></label></div><button data-write id="send">Send position / lineup</button><label>Step<select id="step"><option>1</option><option selected>5</option><option>10</option><option>25</option></select></label><div class="arrows"><span></span><button data-write id="up">↑</button><span></span><button data-write id="left">←</button><button data-write id="down">↓</button><button data-write id="right">→</button></div></div></section><section><div class="row"><button data-write id="lineup">QuickCal mode</button><button data-write id="content">Content mode</button></div><p class="note">Output mode uses Designer GUI editor API; verify actual output. Never use on a live show. Move real light to the numbered physical marker, not to the raster preview.</p><details><summary>Calibration method</summary><p id="methodInfo" class="note"></p><select id="method"><option value="IterLM">Planar / IterLM · fixed optics</option><option value="Auto">Auto</option></select><button data-write id="setMethod">Apply method (before lineups)</button></details></section><section><pre id="status"></pre><details><summary>API details</summary><pre id="stats"></pre></details></section><script>('+iceRemoteClient0528.toString()+')('+p+');</scr'+'ipt></body></html>'
 }
