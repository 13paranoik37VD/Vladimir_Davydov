 // D3PB_WORKSPACE_CONTROLS_080_BEGIN
 function calculatedField080(expression,min,max,step,base=0){
  const n=parseArithmetic064(expression);
  if(n<min||n>max)throw Error('Результат вне диапазона поля');
  if(Number.isFinite(step)&&step>0&&Math.abs((n-base)/step-Math.round((n-base)/step))>1e-7)throw Error('Результат не соответствует шагу '+step);
  return n
 }
 function timelinePngDrop080(tl,asset,target,ratio,fps){
  if(!tl||!asset||asset.kind==='video'||typeof asset.data!=='string'||!asset.data.startsWith('data:image/png;base64,')||!target||target.type==='projector'||!stageKind0517(target)||!Number.isFinite(ratio)||!Number.isInteger(fps)||fps<=0)throw Error('Выбери PNG и экран/поверхность');
  const len=timelineLength(tl),start=Math.min(86400-1/fps,Math.max(0,Math.round(Math.max(0,Math.min(1,ratio))*len*fps)/fps)),duration=Math.min(5,86400-start);
  return {id:uid(),name:asset.name,start,duration,inPoint:0,targets:[target.id],assetId:asset.id,opacity:1,blend:'source-over',fit:'native'}
 }
 let observedDesigner080=null;
 function observeDesigner080(ep,query,response,error=null){
  if(!['probe','feedInventory0534','technicalRead080','topology050','iceAudit0528','inventory050'].includes(query.op))return;
  const host=String(ep.host||''),port=Number(ep.port||0),key=host+':'+port,now=Date.now();
  if(error||!response||!['OK','PARTIAL'].includes(response.status)){observedDesigner080={key,at:now,status:'error',mode:null};return}
  const prior=observedDesigner080?.key===key&&now-observedDesigner080.at<30000?observedDesigner080:null;
  const identity=Array.isArray(response.identity)&&response.identity.length===3&&response.identity.every(Boolean)?response.identity.slice():null;
  const changed=identity&&prior?.identity&&JSON.stringify(identity)!==JSON.stringify(prior.identity);
  const mode=query.op==='topology050'&&typeof response.session?.isRunningSolo==='boolean'?(response.session.isRunningSolo?'Solo':'Session'):changed?null:prior?.mode||null;
  observedDesigner080={key,at:now,status:response.status,identity:identity||prior?.identity||null,mode,modeAt:query.op==='topology050'&&mode?now:changed?0:prior?.modeAt||0}
 }
 function designerStatus080(now=Date.now()){
  const x=observedDesigner080;
  if(!x)return 'Designer: не проверен';
  const date=new Date(x.at).toLocaleTimeString();
  if(x.status==='error')return 'Designer: последнее чтение не удалось · '+date;
  if(now-x.at>30000)return 'Designer: связь не подтверждена сейчас · '+date;
  return 'Designer: чтение '+x.status+' · '+date+' · '+(x.mode&&now-x.modeAt<=30000?x.mode:'Solo/Session не проверен')+(x.identity?' · '+x.identity[0]:'')
 }
 function installWorkspaceControls080(){
  const style=document.createElement('style');style.textContent='.numericCalc080{position:fixed;z-index:50000;font-size:12px;padding:2px 6px;min-height:22px;border:1px solid var(--accent);background:var(--panel2);color:var(--accent);box-shadow:0 2px 8px #0006}.pngDrop080{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}.pngDrop080 button{max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:grab}.pngDrop080 .hint{color:var(--muted)}.tlgrid.drop080{outline:2px solid var(--accent)}';document.head.append(style);
  let field=null,calc=null;
  function clear(){calc?.remove();calc=null;field=null}
  function numeric(el){return el instanceof HTMLInputElement&&el.type==='number'&&!el.disabled&&!el.readOnly}
  function evaluate(el){
   if(!numeric(el)||!el.isConnected)return;
   const expression=prompt('Арифметическое выражение для этого поля',el.value);if(expression===null)return;
   try{const before=el.value,n=calculatedField080(expression,el.min===''?-Infinity:Number(el.min),el.max===''?Infinity:Number(el.max),el.step==='any'?NaN:el.step===''?1:Number(el.step),el.min===''?Number(el.getAttribute('value'))||0:Number(el.min));
    el.value=String(n);if(!el.checkValidity()){el.value=before;throw Error('Значение не прошло проверку поля')}
    if(el.value!==before){el.dispatchEvent(new Event('input',{bubbles:true}));if(el.isConnected)el.dispatchEvent(new Event('change',{bubbles:true}));if(el.isConnected&&el.dataset.mapField)($('#directApply023')||$('#mapApply'))?.click()}
   }catch(e){say(e.message,'warn');alert(e.message)}
   if(el.isConnected)el.focus({preventScroll:true})
  }
  function position(){if(!field||!field.isConnected||!calc){clear();return}const r=field.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight){clear();return}calc.style.top=Math.min(innerHeight-24,Math.max(0,r.bottom+2))+'px';calc.style.left=Math.max(0,Math.min(innerWidth-36,r.right-34))+'px'}
  document.addEventListener('focusin',e=>{clear();if(!numeric(e.target))return;field=e.target;calc=document.createElement('button');calc.type='button';calc.textContent='ƒx';calc.className='numericCalc080';calc.title='Калькулятор поля (Option + =)';calc.setAttribute('aria-label','Рассчитать значение поля');calc.onpointerdown=x=>x.preventDefault();calc.onclick=()=>evaluate(field);(field.closest('dialog')||document.body).append(calc);position()});
  document.addEventListener('focusout',()=>setTimeout(()=>{if(field&&document.activeElement!==field&&document.activeElement!==calc)clear()},0));
  document.addEventListener('scroll',position,true);window.addEventListener('resize',position);
  document.addEventListener('keydown',e=>{if(e.altKey&&!e.ctrlKey&&!e.metaKey&&e.code==='Equal'&&numeric(document.activeElement)){e.preventDefault();e.stopImmediatePropagation();evaluate(document.activeElement)}},true);
  // Middle-button pan keeps the existing selection, region drag, and snapping
  // handlers untouched. Ctrl+wheel zoom is anchored to the cursor.
  const renderMap=renderMapping;renderMapping=function(){renderMap.apply(this,arguments);if(tab!=='mapping')return;for(const c of $$('#mapping .mapscroll canvas')){
   const sc=c.parentElement;let pan=null;
   c.addEventListener('pointerdown',e=>{if(e.button!==1||mapDrag)return;e.preventDefault();e.stopImmediatePropagation();pan={id:e.pointerId,x:e.clientX,y:e.clientY,left:sc.scrollLeft,top:sc.scrollTop};c.setPointerCapture(e.pointerId);c.style.cursor='grabbing'},true);
   c.addEventListener('pointermove',e=>{if(pan?.id!==e.pointerId)return;e.stopImmediatePropagation();sc.scrollLeft=pan.left+pan.x-e.clientX;sc.scrollTop=pan.top+pan.y-e.clientY},true);
   const end=e=>{if(pan?.id!==e.pointerId)return;e.stopImmediatePropagation();pan=null;c.style.cursor='grab';if(c.hasPointerCapture(e.pointerId))c.releasePointerCapture(e.pointerId)};
   for(const type of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(type,end,true);
   c.addEventListener('wheel',e=>{if(!e.ctrlKey||mapDrag||pan)return;e.preventDefault();const levels=[1,2,4,8],i=levels.indexOf(mapZoom),z=levels[Math.max(0,Math.min(3,i+(e.deltaY<0?1:-1)))];if(z===mapZoom)return;const box=c.getBoundingClientRect(),at=[(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height],index=$$('#mapping .mapscroll').indexOf(sc);mapZoom=z;renderMapping();const next=$$('#mapping .mapscroll')[index],nc=next?.querySelector('canvas');if(nc){const b=nc.getBoundingClientRect();next.scrollLeft+=b.left+at[0]*b.width-e.clientX;next.scrollTop+=b.top+at[1]*b.height-e.clientY}},{passive:false});
  }};
  const renderTimeline=renderShow;let targetId='';
  renderShow=function(){renderTimeline.apply(this,arguments);if(tab!=='show')return;const tl=showData().timelines.find(x=>x.id===activeTL),grid=$('.tlgrid');if(!tl||!grid)return;
   const assets=mediaAssets().filter(a=>a.kind!=='video'&&a.data?.startsWith('data:image/png;base64,')),targets=showTargets().filter(o=>o.type!=='projector'&&stageKind0517(o));if(!assets.length||!targets.length)return;
   const panel=document.createElement('div');panel.className='pngDrop080';const label=document.createElement('label');label.textContent='Экран: ';const select=document.createElement('select');select.setAttribute('aria-label','Экран для нового PNG-клипа');for(const o of targets)select.add(new Option(o.name,o.id));select.value=targets.some(o=>o.id===targetId)?targetId:targets.some(o=>o.id===selected)?selected:targets[0].id;targetId=select.value;select.onchange=()=>targetId=select.value;label.append(select);panel.append(label);
   const hint=document.createElement('span');hint.className='hint';hint.textContent='Перетащи PNG на шкалу (клик — в начало)';panel.append(hint);
   let dragAsset='';
   const add=(id,ratio)=>{try{if(!showData().timelines.includes(tl)||project.objects.find(o=>o.id===targetId)!==targets.find(o=>o.id===targetId))throw Error('Timeline или экран изменились');const c=timelinePngDrop080(tl,mediaAsset(id),targets.find(o=>o.id===targetId),ratio,showData().fps);change(()=>{tl.clips.push(c);activeClip=c.id})}catch(e){say(e.message,'warn')}};
   for(const a of assets){const b=document.createElement('button');b.type='button';b.textContent=a.name;b.title='Добавить PNG на выбранный экран';b.draggable=true;b.ondragstart=e=>{dragAsset=a.id;e.dataTransfer.setData('text/plain',a.id);e.dataTransfer.effectAllowed='copy'};b.ondragend=()=>{dragAsset='';grid.classList.remove('drop080')};b.onclick=()=>add(a.id,0);panel.append(b)}
   grid.ondragover=e=>{if(dragAsset){e.preventDefault();e.dataTransfer.dropEffect='copy';grid.classList.add('drop080')}};
   grid.ondragleave=e=>{if(!grid.contains(e.relatedTarget))grid.classList.remove('drop080')};
   grid.ondrop=e=>{if(!dragAsset)return;e.preventDefault();grid.classList.remove('drop080');const rect=(grid.querySelector('.tltrack')||grid.querySelector('.tlruler')||grid).getBoundingClientRect(),id=dragAsset;dragAsset='';add(id,(e.clientX-rect.left)/Math.max(1,rect.width))};
   (grid.closest('.tlZoom064')||grid).before(panel)
  };
  const bar=$('.engineering070');if(bar){const status=document.createElement('span'),b=document.createElement('button');status.setAttribute('role','status');b.textContent='Проверить связь';b.onclick=async()=>{let ep;try{ep=JSON.parse(localStorage.getItem('d3pb-endpoint')||'{}');if(!ep.host||!Number.isInteger(ep.port))throw Error('Сначала сохрани адрес подключения в Build / Sync');b.disabled=true;const a=await iceSend0528(ep,{op:'probe'});if(a.status!=='OK')throw Error('Probe не подтверждён');await iceSend0528(ep,{op:'topology050'});const v=await iceSend0528(ep,{op:'probe'});if(v.status!=='OK'||JSON.stringify(a.identity)!==JSON.stringify(v.identity))throw Error('Stage изменился');}catch(e){if(ep)observeDesigner080(ep,{op:'probe'},null,e);say(e.message,'warn')}finally{b.disabled=false;status.textContent=designerStatus080()}};bar.append(b,status);const refresh=()=>status.textContent=designerStatus080();refresh();setInterval(refresh,1000)}
 }
 try{installWorkspaceControls080()}catch(e){console.error('Workspace controls initialization',e)}
 // D3PB_WORKSPACE_CONTROLS_080_END
