// Universal calibration keeps its points in target-local metres.
function calTriangles090(o){
 return mesh(o,false).flatMap(({v})=>v.slice(2).map((_,i)=>[v[0],v[i+1],v[i+2]]))
}
function barycentric090(p,a,b,c){
 const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),d=p.map((x,i)=>x-a[i]);
 const dot=(x,y)=>x.reduce((sum,n,i)=>sum+n*y[i],0);
 const uu=dot(u,u),uv=dot(u,v),vv=dot(v,v),den=uu*vv-uv*uv;
 if(Math.abs(den)<1e-14)return null;
 const x=(dot(d,u)*vv-dot(d,v)*uv)/den,y=(dot(d,v)*uu-dot(d,u)*uv)/den;
 return [1-x-y,x,y]
}
function blendPoint090(triangle,weights){
 return triangle[0].map((_,i)=>triangle.reduce((sum,v,j)=>sum+v[i]*weights[j],0))
}
function pointOnMesh090(point,triangles){
 return triangles.some(t=>{
  const w=barycentric090(point,...t);
  return w?.every(x=>x>=-1e-6)&&Math.hypot(...sub(blendPoint090(t,w),point))<=.001
 })
}
const isPoint090=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=100000);
function readCal090(data,objects){
 const ids=new Set(objects.map(o=>o.id));
 if(!data||!ids.has(data.target))return null;
 const validId=id=>typeof id==='string'&&/^d3pbq_[0-9a-f]{24}$/.test(id);
 const ids090=new Set(),points=[];
 for(const p of (Array.isArray(data.points)?data.points:[]).slice(0,128)){
  if(!p||!validId(p.id)||ids090.has(p.id)||!isPoint090(p.xyz))continue;
  ids090.add(p.id);points.push({id:p.id,xyz:p.xyz.slice()})
 }
 const projectors=[...new Set(Array.isArray(data.projectors)?data.projectors.filter(id=>objects.some(o=>o.id===id&&o.type==='projector')):[])].slice(0,32);
 const results=(Array.isArray(data.results)?data.results:[]).filter(r=>r&&projectors.includes(r.projector)&&ids090.has(r.point)&&Array.isArray(r.pixel)&&r.pixel.length===2&&r.pixel.every(Number.isFinite)&&typeof r.method==='string'&&typeof r.projectorUid==='string'&&Array.isArray(r.identity)&&r.identity.length===3&&r.identity.every(x=>typeof x==='string')).slice(0,4096);
 return {target:data.target,points,projectors,results}
}
function openCal090(){
 const owner=project,targets=owner.objects.filter(o=>o.type!=='projector'&&mesh(o,false).length);
 const projectors=owner.objects.filter(o=>o.type==='projector');
 if(!targets.length||!projectors.length){say('Добавь поверхность или OBJ и хотя бы один проектор.','warn');return}
 let draft=readCal090(owner.universalCal090,owner.objects)||{target:targets[0].id,points:[],projectors:[],results:[]};
 if(!targets.some(o=>o.id===draft.target))draft={target:targets[0].id,points:[],projectors:[],results:[]};
 let pitch=-20,yaw=30,pointId=draft.points[0]?.id,ready=null,busy=false;
 const target=()=>targets.find(o=>o.id===draft.target);
 const endpoint=()=>({host:$('#calHost090').value.trim(),port:Number($('#calPort090').value)});
 let ep={host:'',port:80};try{Object.assign(ep,JSON.parse(localStorage.getItem('d3pb-endpoint')||'{}'))}catch{}
 modal('Универсальная калибровка','<div class="formgrid"><label>Объект<select id="calTarget090"></select></label><label>Проекторы<select multiple size="4" id="calProjectors090"></select></label></div>'+
  '<div class="row"><label>Поворот <input type="range" min="-180" max="180" value="30" id="calYaw090"></label><label>Наклон <input type="range" min="-90" max="90" value="-20" id="calPitch090"></label></div>'+
  '<p>Щёлкни по поверхности, чтобы добавить Reference Point.</p><canvas id="calMesh090" width="720" height="330" style="width:100%;height:auto;background:#111922;border:1px solid #536470"></canvas>'+
  '<div class="row"><label>Точка <select id="calPoint090"></select></label>'+['X','Y','Z'].map((a,i)=>'<label>'+a+' (м) <input style="width:8em" type="number" step=".001" id="calCoord090_'+i+'"></label>').join('')+
  '<button id="calEdit090">Применить координаты</button><button id="calRemove090">Удалить точку</button></div>'+
  '<details class="section" open><summary>Designer и QuickCal</summary><div class="row"><label>IP <input id="calHost090" value="'+safe(ep.host)+'"></label><label>Порт <input type="number" id="calPort090" value="'+safe(ep.port)+'"></label><button id="calTransfer090">Проверить и перенести точки</button></div>'+
  '<p>Выбери P на модели. На физическом объекте найди соответствующий угол или метку и совмести с ним светящийся курсор.</p>'+
  '<div class="row"><button id="calOpenEditor090">Открыть QuickCal в Designer</button><button id="calCloseEditor090">Вернуть показ контента</button><button id="calRead090">Считать совмещение</button></div>'+
  '<div class="row"><button id="calCursorStart090">Показать крестик на проекторе</button><button id="calCursorStop090" disabled>Убрать крестик</button></div>'+
  '<p id="calCursorStatus090" role="status">Стрелки двигают крестик на растре. Включи вывод, чтобы видеть движение на физическом проекторе.</p>'+
  '<p id="calPointHint090"></p><canvas id="calRaster090" width="800" height="600" tabindex="0" aria-label="Растр проектора, перетаскивание и стрелки" style="display:block;width:100%;height:auto;max-height:30vh;object-fit:contain;background:#111922;border:1px solid #536470;touch-action:none"></canvas>'+
  '<p class="note">Растр на Mac задаёт координаты. Отправь позицию, чтобы увидеть её в режиме QuickCal. Для точного совмещения можно двигать метку в Designer и считать результат обратно.</p>'+
  '<div class="row"><label>Шаг стрелок <select id="calRasterStep090"><option>1</option><option>5</option><option>10</option></select></label></div>'+
  '<div class="row"><label>Проектор <select id="calLineupPj090"></select></label><label>X (px) <input type="number" id="calPixelX090" min="0"></label><label>Y (px) <input type="number" id="calPixelY090" min="0"></label><button id="calLineup090">Отправить позицию QuickCal</button></div></details>'+
  '<p id="calStatus090" role="status"></p>',()=>{
   if(busy||owner!==project)return false;
   if(liveCursor){status.textContent='Убери крестик перед закрытием калибровки.';return false}
   save();return true
  },'Сохранить калибровку');
 const box=$('#modalBody'),cv=$('#calMesh090'),g=cv.getContext('2d'),status=$('#calStatus090');
 const objectSelect=$('#calTarget090'),pjSelect=$('#calProjectors090'),pointSelect=$('#calPoint090'),lineupPj=$('#calLineupPj090'),px=$('#calPixelX090'),py=$('#calPixelY090');
 for(const o of targets)objectSelect.add(new Option(o.name,o.id,false,o.id===draft.target));
 for(const o of projectors)pjSelect.add(new Option(o.name,o.id,false,draft.projectors.includes(o.id)));
 let triangles=calTriangles090(target()),hit=[];
 let screenPoints=[];
 const picked=()=>draft.points.find(p=>p.id===pointId);
 const selectedPj=()=>projectors.find(o=>o.id===lineupPj.value);
 const raster=$('#calRaster090'),rasterCtx=raster.getContext('2d'),pointHint=$('#calPointHint090');
 function paintRaster(){
  const pj=selectedPj(),[w,h]=pj?resolution(pj):[800,600];
  const size=Math.min(1,840/Math.max(w,h)),W=Math.max(1,Math.round(w*size)),H=Math.max(1,Math.round(h*size));
  if(raster.width!==W||raster.height!==H){raster.width=W;raster.height=H}
  raster.style.width='min(100%, '+Math.round(250*w/h)+'px)';
  rasterCtx.clearRect(0,0,W,H);
  rasterCtx.strokeStyle='#405763';rasterCtx.beginPath();
  for(let i=1;i<8;i++){const x=i*W/8,y=i*H/8;rasterCtx.moveTo(x,0);rasterCtx.lineTo(x,H);rasterCtx.moveTo(0,y);rasterCtx.lineTo(W,y)}
  rasterCtx.stroke();
  const x=px.valueAsNumber*W/w,y=py.valueAsNumber*H/h;
  if(!Number.isFinite(x)||!Number.isFinite(y))return;
  rasterCtx.strokeStyle='#ffc374';rasterCtx.lineWidth=2;rasterCtx.beginPath();
  rasterCtx.moveTo(x-14,y);rasterCtx.lineTo(x+14,y);rasterCtx.moveTo(x,y-14);rasterCtx.lineTo(x,y+14);
  rasterCtx.stroke()
 }
 function setPixel(x,y){
  const pj=selectedPj();if(!pj||busy||!picked())return;
  const [w,h]=resolution(pj);
  px.value=clamp(Math.round(x),0,w-1);py.value=clamp(Math.round(y),0,h-1);paintRaster();queueCursor()
 }
 function rasterPointer(e){
  const pj=selectedPj();if(!pj)return;
  const box=raster.getBoundingClientRect(),[w,h]=resolution(pj),scale=Math.min(box.width/w,box.height/h);
  setPixel((e.clientX-box.left-(box.width-w*scale)/2)/scale,(e.clientY-box.top-(box.height-h*scale)/2)/scale)
 }
 raster.onpointerdown=e=>{if(e.button!==0||busy)return;raster.setPointerCapture(e.pointerId);rasterPointer(e)};
 raster.onpointermove=e=>{if(raster.hasPointerCapture(e.pointerId))rasterPointer(e)};
 raster.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!delta||!selectedPj()||!picked())return;
  e.preventDefault();e.stopPropagation();
  const step=Number($('#calRasterStep090').value),[w,h]=resolution(selectedPj());
  setPixel((px.value?px.valueAsNumber:w/2)+delta[0]*step,(py.value?py.valueAsNumber:h/2)+delta[1]*step)
 };
 px.oninput=py.oninput=()=>{paintRaster();queueCursor()};

 const cursorStatus=$('#calCursorStatus090');
 const cursorStart=$('#calCursorStart090'),cursorStop=$('#calCursorStop090');
 const protectedInputs=[objectSelect,pjSelect,pointSelect,lineupPj,$('#calHost090'),$('#calPort090'),$('#calEdit090'),$('#calRemove090'),$('#calTransfer090'),$('#calOpenEditor090'),$('#calCloseEditor090'),$('#calRead090')];
 let liveCursor=null,cursorRequest=null,nextPixel=null,cursorHeartbeat=null;
 function cursorControls(){
  cursorStart.disabled=Boolean(liveCursor)||!picked()||!selectedPj();
  cursorStop.disabled=!liveCursor;
  for(const el of protectedInputs)el.disabled=Boolean(liveCursor);
  $('#calEdit090').disabled=Boolean(liveCursor)||!picked();
  $('#calRemove090').disabled=Boolean(liveCursor)||!picked()
 }
 function queueCursor(){
  const pj=selectedPj(),pixel=[px.valueAsNumber,py.valueAsNumber];
  if(!liveCursor||!pj||!pixel.every(Number.isInteger))return;
  const [w,h]=resolution(pj);
  if(pixel[0]<0||pixel[1]<0||pixel[0]>=w||pixel[1]>=h)return;
  nextPixel=pixel;
  pumpCursor()
 }
 function pumpCursor(){
  if(!liveCursor||cursorRequest||!nextPixel)return;
  const session=liveCursor,pixel=nextPixel;nextPixel=null;
  cursorRequest=iceSend0528(session.ep,{...session.target,op:'calCursor090',action:'move',texture:session.texture,pixel})
   .then(r=>{
    if(r.status!=='CURSOR_VISIBLE'||r.texture!==session.texture)throw Error(feedError0534(r));
    cursorStatus.textContent='Крестик на '+selectedPj().name+' · '+r.pixel.join(', ')+' px'
   }).catch(e=>{nextPixel=null;clearInterval(cursorHeartbeat);cursorStatus.textContent='Связь с крестиком прервана. '+e.message})
   .finally(()=>{cursorRequest=null;if(nextPixel)pumpCursor()})
 }
 async function stopCursor(){
  if(!liveCursor)return;
  clearInterval(cursorHeartbeat);nextPixel=null;
  const session=liveCursor;
  if(cursorRequest)await cursorRequest;
  const r=await iceSend0528(session.ep,{...session.target,op:'calCursor090',action:'stop',texture:session.texture});
  if(r.status!=='CURSOR_STOPPED')throw Error(feedError0534(r));
  liveCursor=null;cursorControls();cursorStatus.textContent='Крестик убран. Проектор вернулся к контенту.'
 }
 $('#modal').addEventListener('close',()=>{if(liveCursor)void stopCursor().catch(()=>{})},{once:true});
 raster.closest('details').addEventListener('keydown',e=>{
  if(!liveCursor||e.target===raster||e.target.matches('input,select,textarea')||!e.key.startsWith('Arrow'))return;
  raster.onkeydown(e)
 });
 function save(){change(()=>owner.universalCal090=structuredClone(draft))}
 function calibrationKey(){return JSON.stringify([draft.target,draft.projectors,draft.points,target().pos,target().rot,target().scale,endpoint()])}
 function checkSession(){
  if(!$('#modal').open||owner!==project||!status.isConnected)throw Error('Проект или окно калибровки изменились.')
 }
 function redraw(){
  const view=p=>rotate(p,[pitch,yaw,0]),xs=triangles.flatMap(t=>t.map(view));
  g.clearRect(0,0,cv.width,cv.height);hit=[];
  if(!xs.length)return;
  const min=[Infinity,Infinity],max=[-Infinity,-Infinity];
  for(const p of xs)for(let i=0;i<2;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i])}
  const k=Math.min((cv.width-46)/Math.max(1e-6,max[0]-min[0]),(cv.height-46)/Math.max(1e-6,max[1]-min[1]));
  const screen=p=>[cv.width/2+k*(p[0]-(min[0]+max[0])/2),cv.height/2-k*(p[1]-(min[1]+max[1])/2),p[2]];
  hit=triangles.map(t=>({t,screen:t.map(p=>screen(view(p)))}));
  for(const {screen:p} of hit.slice().sort((a,b)=>a.screen.reduce((sum,p)=>sum+p[2],0)-b.screen.reduce((sum,p)=>sum+p[2],0))){
   g.beginPath();g.moveTo(p[0][0],p[0][1]);for(const pt of p.slice(1))g.lineTo(pt[0],pt[1]);g.closePath();
   g.fillStyle='#283c47';g.strokeStyle='#6b909e';g.fill();g.stroke()
  }
  screenPoints=draft.points.map(p=>screen(view(p.xyz)));
  draft.points.forEach((p,i)=>{
   const [x,y]=screenPoints[i];g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fillStyle=p.id===pointId?'#ffc374':'#78e0e6';g.fill();g.font='13px sans-serif';g.fillText('P'+(i+1),x+8,y-5)
  })
 }
 function showPoint(){
  const point=picked(),pj=selectedPj(),last=draft.results.find(r=>r.projector===pj?.id&&r.point===pointId);
  for(let i=0;i<3;i++)$('#calCoord090_'+i).value=point?.xyz[i].toFixed(5)??'';
  px.value=last?Math.round(last.pixel[0]):'';py.value=last?Math.round(last.pixel[1]):'';
  $('#calEdit090').disabled=$('#calRemove090').disabled=!point;
  $('#calLineup090').disabled=!point||!pj;
  const n=draft.points.findIndex(p=>p.id===pointId);
  pointHint.textContent=point&&pj?'P'+(n+1)+' · '+pj.name+' · '+resolution(pj).join('×')+' px · метка Designer '+point.id+(last?' · сохранено '+last.pixel.map(Math.round).join(', ')+' px':' · ожидает совмещения'):'Выбери точку и проектор.';
  paintRaster();cursorControls()
 }
 function refresh(){
  pointSelect.replaceChildren(...draft.points.map((p,i)=>new Option('P'+(i+1),p.id,false,p.id===pointId)));
  const prior=lineupPj.value;
  lineupPj.replaceChildren(...projectors.filter(p=>draft.projectors.includes(p.id)).map(p=>new Option(p.name,p.id,false,p.id===prior)));
  showPoint();redraw()
 }
 objectSelect.onchange=()=>{
  if(draft.points.length&&!confirm('Выбрать другой объект и очистить локальный список точек?')){objectSelect.value=draft.target;return}
  draft.target=objectSelect.value;draft.points=[];draft.results=[];pointId=null;ready=null;triangles=calTriangles090(target());refresh()
 };
 pjSelect.onchange=()=>{draft.projectors=[...pjSelect.selectedOptions].map(o=>o.value).slice(0,32);ready=null;refresh()};
 pointSelect.onchange=()=>{pointId=pointSelect.value;showPoint();redraw()};
 lineupPj.onchange=showPoint;
 $('#calYaw090').oninput=e=>{yaw=+e.target.value;redraw()};
 $('#calPitch090').oninput=e=>{pitch=+e.target.value;redraw()};
 cv.onclick=e=>{
  if(busy||liveCursor||draft.points.length>=128)return;
  const r=cv.getBoundingClientRect(),at=[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height];
  const marker=screenPoints.findIndex(([x,y])=>Math.hypot(x-at[0],y-at[1])<10);
  if(marker>=0){pointId=draft.points[marker].id;refresh();return}
  let nearest=null;
  for(const f of hit){
   const w=barycentric090(at,...f.screen.map(p=>p.slice(0,2)));
   if(!w?.every(x=>x>=-1e-7))continue;
   const depth=blendPoint090(f.screen,w)[2];
   if(!nearest||depth>nearest.depth)nearest={depth,xyz:blendPoint090(f.t,w)}
  }
  if(!nearest)return;
  pointId='d3pbq_'+crypto.randomUUID().replaceAll('-','').slice(0,24);
  draft.points.push({id:pointId,xyz:nearest.xyz});ready=null;refresh()
 };
 $('#calEdit090').onclick=()=>{
  const inputs=[0,1,2].map(i=>$('#calCoord090_'+i)),xyz=inputs.map(e=>e.valueAsNumber),point=picked();
  if(!point||!isPoint090(xyz)||!pointOnMesh090(xyz,triangles)){status.textContent='Укажи XYZ точки на поверхности выбранной модели.';return}
  point.xyz=xyz;ready=null;draft.results=draft.results.filter(r=>r.point!==pointId);refresh()
 };
 $('#calRemove090').onclick=()=>{
  draft.points=draft.points.filter(p=>p.id!==pointId);draft.results=draft.results.filter(r=>r.point!==pointId);
  pointId=draft.points[0]?.id;ready=null;refresh()
 };
 async function plan(){
  if(project.ice0528?.locked)throw Error('Сцена защищена Calibration Lock.');
  if(!draft.points.length||!draft.projectors.length)throw Error('Расставь точки и выбери проекторы.');
  if(!draft.points.every(p=>pointOnMesh090(p.xyz,triangles)))throw Error('Координаты точки вышли за поверхность.');
  const key=calibrationKey(),ep=endpoint(),v=await iceSend0528(ep,{op:'probe'});
  checkSession();
  if(key!==calibrationKey()||v.status!=='OK')throw Error('Проверь подключение и активный Stage.');
  const binding=(o,kind)=>{
   const rows=v.stage.filter(r=>r.kind===kind&&String(r.name).toLowerCase()===o.name.toLowerCase());
   if(rows.length!==1||!rows[0].uid||!rows[0].path)throw Error('Сверь объект в Designer: '+o.name);
   const {uid,path}=rows[0];return {uid,path}
  };
  return {ep,key,identity:v.identity,surface:binding(target(),stageKind0517(target())||'surface'),
   projectors:draft.projectors.map(id=>binding(projectors.find(p=>p.id===id),'projector')),
   points:draft.points.map(p=>({name:p.id,world:world(target(),p.xyz)}))}
 }
 function run(fn){return async()=>{
  if(busy)return;busy=true;const controls=[...box.querySelectorAll('input,button,select')];
  for(const el of controls)el.disabled=true;$('#modalOK').disabled=true;
  try{await fn()}catch(e){status.textContent=e.message;ready=null}
  finally{busy=false;for(const el of controls)el.disabled=false;$('#modalOK').disabled=false;if(status.isConnected){$('#calLineup090').disabled=!picked()||!selectedPj();cursorControls();if(liveCursor)raster.focus()}}
 }}
 $('#calTransfer090').onclick=run(async()=>{
  const {ep,key,...payload}=await plan(),request={op:'calRefs090',...payload};
  const preview=await iceSend0528(ep,request);checkSession();
  if(preview.status!=='REFS_PREVIEW')throw Error(feedError0534(preview));
  if(!confirm('Перенести точки в '+payload.identity[0]+'? Новых: '+preview.create.length+', уже есть: '+preview.existing.length))return;
  if(key!==calibrationKey())throw Error('План изменился после предпросмотра.');
  const result=await iceSend0528(ep,{...request,stamp:preview.stamp});checkSession();
  if(result.status!=='APPLIED'||result.references.length!==draft.points.length)throw Error(feedError0534(result));
  ready={key,identity:payload.identity};status.textContent='Designer подтвердил точки: '+result.references.length
 });
 cursorStart.onclick=run(async()=>{
  const pj=selectedPj(),point=picked();
  if(!pj||!point)throw Error('Выбери проектор и точку.');
  const {ep,identity,projectors:remote}=await plan();
  const projector=remote[draft.projectors.indexOf(pj.id)],target={identity,projector};
  if(!confirm('Показать крестик на физическом выходе '+pj.name+' в '+identity[0]+'?'))return;
  const [w,h]=resolution(pj);
  const pixel=[px.valueAsNumber,py.valueAsNumber].map((n,i)=>clamp(Number.isFinite(n)?Math.round(n):Math.floor([w,h][i]/2),0,[w,h][i]-1));
  const result=await iceSend0528(ep,{...target,op:'calCursor090',action:'start',confirm:true,pixel});
  if(result.status!=='CURSOR_VISIBLE')throw Error(feedError0534(result));
  liveCursor={ep,target,texture:result.texture};
  if(!status.isConnected||!$('#modal').open){await stopCursor();return}
  px.value=result.pixel[0];py.value=result.pixel[1];paintRaster();
  cursorHeartbeat=setInterval(()=>{if(!cursorRequest)queueCursor()},8000);
  cursorStatus.textContent='Крестик на '+pj.name+' · '+result.pixel.join(', ')+' px · двигай стрелками.'
 });
 cursorStop.onclick=run(stopCursor);
 function editor(open){return run(async()=>{
  const pj=selectedPj();if(!pj)throw Error('Выбери проектор.');
  const {ep,identity,projectors:remote}=await plan();
  const projector=remote[draft.projectors.indexOf(pj.id)];
  if(!confirm((open?'Открыть QuickCal на выходе ':'Вернуть контент на выход ')+pj.name+' в '+identity[0]+'?'))return;
  const result=await iceSend0528(ep,{op:'calEditor090',identity,projector,open,confirm:true});
  checkSession();
  if(result.status!=='EDITOR_REQUESTED')throw Error(feedError0534(result));
  status.textContent=open?'В Designer выбери Line up points и перетащи метку на объекте. Затем нажми «Считать совмещение».':'Designer получил команду возврата к контенту.'
 })}
 $('#calOpenEditor090').onclick=editor(true);
 $('#calCloseEditor090').onclick=editor(false);
 $('#calRead090').onclick=run(async()=>{
  const pj=selectedPj(),pt=picked();if(!pj||!pt)throw Error('Выбери точку и проектор.');
  const {ep,identity,surface,projectors:remote,points}=await plan();
  const audit=await iceSend0528(ep,{op:'iceAudit0528',identity});
  checkSession();
  if(audit.status!=='OK'||JSON.stringify(audit.identity)!==JSON.stringify(identity))throw Error('Stage изменился после проверки.');
  const point=points.find(p=>p.name===pt.id),ref=audit.references.find(r=>r.name===pt.id&&r.parent===surface.uid&&r.world&&Math.hypot(...sub(r.world,point.world))<.001);
  const remotePj=audit.projectors.find(p=>p.uid===remote[draft.projectors.indexOf(pj.id)].uid);
  const match=remotePj?.points?.find(r=>r.uid===ref?.uid&&r.poses===1&&r.pixel);
  if(!match)throw Error('Для этой точки в Designer пока нет подтверждённого совмещения.');
  record(pj,pt,identity,remotePj,match.pixel);
  status.textContent='Совмещение считано: '+pj.name+' · '+match.pixel.map(Math.round).join(', ')+' px'
 });
 function record(pj,pt,identity,remote,pixel){
  draft.results=draft.results.filter(x=>x.projector!==pj.id||x.point!==pt.id);
  draft.results.push({point:pt.id,projector:pj.id,projectorUid:remote.uid,identity,pixel,method:remote.method,pose:{position:remote.position,rotation:remote.rotation,aim:remote.aim,throw:remote.throw,shift:remote.shift,lineups:remote.lineups,required:remote.required}});
  save();showPoint()
 }
 $('#calLineup090').onclick=run(async()=>{
  const pt=picked(),pj=selectedPj(),pixel=[px.valueAsNumber,py.valueAsNumber];
  if(!pt||!pj||!pixel.every(x=>Number.isInteger(x)&&x>=0))throw Error('Выбери проектор, точку и координаты растра.');
  const {ep,key,points,projectors:remotePjs,...payload}=await plan();
  if(!ready||ready.key!==key||JSON.stringify(ready.identity)!==JSON.stringify(payload.identity))throw Error('Сначала проверь и перенеси точки в этот Stage.');
  if(!confirm('Записать QuickCal для '+pj.name+' в '+payload.identity[0]+' на '+pixel.join(', ')+' px?'))return;
  await stopCursor();
  const r=await iceSend0528(ep,{...payload,op:'calLineup090',projectors:[remotePjs[draft.projectors.indexOf(pj.id)]],points:points.filter(x=>x.name===pt.id),pixel,confirm:true});
  checkSession();
  if(r.status!=='LINEUP_CONFIRMED')throw Error(feedError0534(r));
  record(pj,pt,payload.identity,r.projector,r.pixel);
  status.textContent='QuickCal подтверждён: '+pj.name+' · '+r.pixel.join(', ')+' px'
 });
 refresh()
}
const previousCalLoad090=loadProject;
loadProject=function(raw){
 const p=previousCalLoad090(raw),data=readCal090(JSON.parse(raw).universalCal090,p.objects);
 if(data)p.universalCal090=data;
 return p
};
workspaceUI080.openUniversalCal=openCal090;
workspaceUI080.chooseCalibration=()=>{
 modal('Калибровка проекторов','<div class="row"><button id="universalMode090">Универсальная калибровка</button><button id="iceMode090">Калибровка ледовой площадки</button></div>',null,'Закрыть');
 $('#universalMode090').onclick=openCal090;
 $('#iceMode090').onclick=openIce0528
};
