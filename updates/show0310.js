
// D3PB_SHOW_0310
(function showIntegration0310(){
'use strict';
let busy=false;
function open0310(){
 let ep={host:'',port:80};try{Object.assign(ep,JSON.parse(localStorage.getItem('d3pb-endpoint')||'{}'))}catch{}
 const ts=showData().timelines||[];
 const screens=project.objects.filter(o=>o.visible&&o.type!=='projector'&&mediaTarget(o));
 let root='';try{root=localStorage.getItem('d3pb-mesh-root:'+ep.host)||''}catch{}
 let log=[],remote=null;
 modal('Disguise r34.3 · Mapping / Timeline 0.3.10.1','<p>Только тестовый Solo-проект. Перенос редактируемых Feed Mappings и базовых клипов. Stage и физические Feeds не изменяются.</p><div class="formgrid"><div><label>IPv4</label><input id="host310" value="'+safe(ep.host)+'"></div><div><label>API port</label><input id="port310" type="number" value="'+safe(ep.port)+'"></div></div><label>Папка текущего проекта Windows</label><input id="root310" style="width:100%" value="'+safe(root)+'"><div class="row"><button id="probe310">Refresh / Diagnostics</button><button id="report310">Save report</button></div><p id="status310">Сначала Refresh</p><label>ScreenRect units (тест)</label><select id="units310"><option value="normalized">Normalized UV</option><option value="pixels">Pixels</option></select><div class="section"><h3>Content Mapping / PNG masks</h3><select id="screen310">'+screens.map(o=>'<option value="'+safe(o.id)+'">'+safe(o.name)+'</option>').join('')+'</select><button id="map310">Transfer selected Mapping + mask</button></div><div class="section"><h3>Timeline</h3><select id="tl310">'+ts.map(t=>'<option value="'+safe(t.id)+'">'+safe(t.name)+'</option>').join('')+'</select><button id="timeline310" class="primary">Transfer clips + media + Mapping</button><p class="note">Один Timeline в текущий Track. Файлы до 64 MB; если ресурсы не обнаружены — переоткрой тот же проект. Существующие слои не перезаписываются. Сложные эффекты и warp будут отмечены в отчёте.</p></div><pre id="result310" style="white-space:pre-wrap;overflow:auto;max-height:34vh;background:#101114;padding:10px"></pre>',null,'Закрыть');
 const out=v=>{log.push(v);const el=$('#result310');if(el)el.textContent=JSON.stringify(log,null,2)};
 const params=()=>({host:$('#host310').value.trim(),port:Number($('#port310').value),root:$('#root310').value.trim()});
 function unwrap(v){for(let i=0;i<8;i++){if(typeof v==='string'){try{v=JSON.parse(v);continue}catch{return v}}if(!v||typeof v!=='object'||v.show0310||v.show037)return v;v=v.value??v.returnValue??v.result??v; }return v}
 async function send(p,q){const info=await fetch('/bridge/info',{cache:'no-store'}).then(r=>r.json());const r=await fetch('/bridge/show/0310',{method:'POST',headers:{'X-D3PB-Token':info.token,'Content-Type':'application/json'},body:JSON.stringify({host:p.host,port:p.port,root:p.root,...q})});const v=await r.json();if(!r.ok||v.error)throw Error(v.error||r.status);const a=unwrap(v);if(!a?.show0310&&!a?.show037)throw Error('Bridge reply: '+JSON.stringify(a));return a}
 async function probe(p){const v=await send(p,{op:'probe'});if(v.status!=='OK'||!v.identity?.[0])throw Error('Invalid Designer identity');remote={p,v};$('#status310').textContent=v.identity.join(' / ')+' · '+v.stage.length+' объектов';return v}
 function ready(p){if(!remote||remote.p.host!==p.host||remote.p.port!==p.port||remote.p.root!==p.root)throw Error('Сначала Refresh');return remote.v}
 function guard(fn){return async()=>{if(busy)return;busy=true;try{await fn()}catch(e){out({status:'ERROR',message:e.message||String(e)})}finally{busy=false}}}
 const key=n=>String(n||'').replace(/\\/g,'/').split('/').pop().replace(/\.apx$/i,'').toLowerCase();
 async function blobFor(a){if(typeof a.data!=='string'||!a.data.startsWith('data:'))throw Error('Media data unavailable: '+a.name);return await fetch(a.data).then(r=>r.blob())}
 async function upload(p,v,blob,folder,ext){if(!blob.size||blob.size>64*1024*1024)throw Error('Asset exceeds 64 MB pilot limit');if(!crypto.subtle)throw Error('Local secure context required');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');let a;for(let off=0;off<blob.size;off+=192*1024){if(!$('#result310'))throw Error('Cancelled');let bytes=new Uint8Array(await blob.slice(off,off+192*1024).arrayBuffer()),s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));a=await send(p,{op:'asset',identity:v.identity,folder,ext,sha:hash,total:blob.size,offset:off,data:btoa(s)});if(['READY','WAIT_REOPEN'].includes(a.status))break;if(a.status!=='PART')throw Error('Asset upload: '+JSON.stringify(a))}out({operation:'asset',folder,bytes:blob.size,...a});if(a.status!=='READY')throw Error('Файл передан. Переоткрой тот же проект Designer, Refresh и повтори.');return a.resource}
 async function media(p,v,a){const matches=(v.timeline?.media||[]).filter(m=>key(m.name)===key(a.name)||key(m.path)===key(a.name));if(matches.length===1)return matches[0].path;if(matches.length>1)throw Error('Неоднозначное медиа '+a.name);const blob=await blobFor(a),ext=({'image/png':'.png','image/jpeg':'.jpg','video/mp4':'.mp4','video/quicktime':'.mov','video/webm':'.webm'})[blob.type];if(!ext)throw Error('Unsupported media format: '+blob.type);return upload(p,v,blob,'VideoFile',ext)}
 async function maskBlob(o,r){
  const im=await imageData(o.image),w=r?r.dst[2]:im.naturalWidth,h=r?r.dst[3]:im.naturalHeight;
  if(w>16384||h>16384||w*h>32e6)throw Error('Mask too large');
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='black';g.fillRect(0,0,w,h);
  // PNG mask is normalized white + alpha by the editor. Composite over black for a luminance multiplier.
  if(r){const [W,H]=resolution(o),[x,y,rw,rh]=r.dst;g.drawImage(im,x*im.naturalWidth/W,y*im.naturalHeight/H,rw*im.naturalWidth/W,rh*im.naturalHeight/H,0,0,w,h)}else g.drawImage(im,0,0,w,h);
  return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Mask encode failed')),'image/png'))
 }
 function plan(o,a,fit='stretch'){
  if(o.previewLayers?.length)throw Error('Preview Layers require separate composition transfer');
  const full=resolution(o),canvas=[a.w,a.h];if(!canvas.every(Number.isSafeInteger)||canvas.some(x=>x<=0))throw Error('Media resolution unavailable');
  let regions=[];
  if(Array.isArray(o.contentMap)){if(!o.contentMap.length)throw Error('Empty Content Mapping');for(const r of o.contentMap){if(r.assetId!==a.id)throw Error('Mapping references another media asset');if(r.rot||r.flipX||r.flipY||r.warpMesh)throw Error('Rotation/flip/warp not implemented in this pilot');if(!mapValid(r,a,...full))throw Error('Invalid region');regions.push({src:[r.sx,r.sy,r.sw,r.sh],dst:[r.dx,r.dy,r.dw,r.dh],mask:''})}}
  else if(fit==='native'){let w=Math.min(a.w,full[0]),h=Math.min(a.h,full[1]);regions=[{src:[0,0,w,h],dst:[0,0,w,h],mask:''}]}
  else if(fit==='contain'){let k=Math.min(full[0]/a.w,full[1]/a.h),w=Math.max(1,Math.round(a.w*k)),h=Math.max(1,Math.round(a.h*k));regions=[{src:[0,0,a.w,a.h],dst:[Math.floor((full[0]-w)/2),Math.floor((full[1]-h)/2),w,h],mask:''}]}
  else if(fit==='stretch'){regions=[{src:[0,0,a.w,a.h],dst:[0,0,...full],mask:''}]}
  else throw Error('Unsupported fit '+fit);
  return {name:o.name,canvas,full,units:$('#units310').value,regions,mask:''}
 }
 async function masks(p,v,o,q){if(o.type!=='mask')return q;
  // FeedRect masks are sampled per target region; no masking unrelated screens.
  for(const r of q.regions){r.mask=await upload(p,v,await maskBlob(o,r),'DxTexture','.png')}
  return q
 }
 function localTarget(v,o){const matches=v.stage.filter(x=>x.kind!=='projector'&&key(x.name)===key(o.name));if(matches.length!==1)throw Error('Missing or ambiguous Stage target '+o.name);if(!matches[0].resolution||matches[0].resolution.some((x,i)=>Math.abs(x-resolution(o)[i])>.001))throw Error('Screen resolution differs '+o.name)}
 $('#probe310').onclick=guard(async()=>out(await probe(params())));
 $('#report310').onclick=()=>download('D3PB_Show_0310_report.json',JSON.stringify(log,null,2),'application/json');
 $('#map310').onclick=guard(async()=>{const p=params(),v=ready(p),o=screens.find(x=>x.id===$('#screen310').value);if(!o)throw Error('Select screen');localTarget(v,o);const a=mediaAsset(o.contentMap?.[0]?.assetId||o.mediaId)||(o.type==='mask'?{id:'mask',name:o.name,w:resolution(o)[0],h:resolution(o)[1]}:null);if(!a)throw Error('Assign media first');const q=plan(o,a,o.mediaFit||'native');if(!confirm('Перенести Mapping / маски '+o.name+' в Solo-проект '+v.identity[0]+'?'))return;out(await send(p,{op:'mapping2',identity:v.identity,...await masks(p,v,o,q)}))});
 $('#timeline310').onclick=guard(async()=>{const p=params(),v=ready(p),tl=ts.find(t=>t.id===$('#tl310').value);if(!tl||!v.timeline?.uid)throw Error('Select Timeline and active Track');if(!confirm('Перенести '+tl.clips.length+' клипов в '+v.timeline.path+'? Без запуска playback.'))return;const jobs=[],names=new Set();for(const c of tl.clips||[]){for(const id of c.targets||[]){try{const o=screens.find(x=>x.id===id),a=mediaAsset(c.assetId);if(!o||!a)throw Error('Missing target/media');if(c.inPoint||c.opacity!==1||c.blend!=='source-over')throw Error('Advanced clip settings not implemented');localTarget(v,o);const n=c.targets.length>1?c.name+' · '+o.name:c.name;if(names.has(n.toLowerCase()))throw Error('Duplicate layer name');names.add(n.toLowerCase());jobs.push({o,a,c,n,q:plan(o,a,c.fit||'stretch')})}catch(e){out({status:'SKIPPED',clip:c.name,target:id,reason:e.message})}}}
  if(!jobs.length){out({status:'EMPTY'});return}for(const j of jobs){if(!$('#result310'))return;let mp=await media(p,v,j.a);const q=await masks(p,v,j.o,j.q);const result=await send(p,{op:'timeline2',identity:v.identity,...q,trackUid:v.timeline.uid,mediaPath:mp,layerName:j.n,start:j.c.start,duration:j.c.duration});out(result);if(result.status==='DESIGNER_ERROR')return}
 });
}
// Put the new entry next to the old Timeline button, not at the hidden end of the global toolbar.
const observer=new MutationObserver(()=>{const old=$('#timeline037');if(old&&!$('#open310')){const b=document.createElement('button');b.id='open310';b.className='primary';b.textContent='Mapping / Timeline 0.3.10.1';b.onclick=()=>{$('#modal').close();open0310()};old.after(b)}});
observer.observe($('#modalBody'),{childList:true,subtree:true});
})();
