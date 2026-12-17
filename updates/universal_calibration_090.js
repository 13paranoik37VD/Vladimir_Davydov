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
  '<div class="row"><label>Проектор <select id="calLineupPj090"></select></label><label>X (px) <input type="number" id="calPixelX090" min="0"></label><label>Y (px) <input type="number" id="calPixelY090" min="0"></label><button id="calLineup090">Отправить позицию QuickCal</button></div></details>'+
  '<p id="calStatus090" role="status"></p>',()=>{
   if(busy||owner!==project)return false;
   save();return true
  },'Сохранить калибровку');
 const box=$('#modalBody'),cv=$('#calMesh090'),g=cv.getContext('2d'),status=$('#calStatus090');
 const objectSelect=$('#calTarget090'),pjSelect=$('#calProjectors090'),pointSelect=$('#calPoint090'),lineupPj=$('#calLineupPj090'),px=$('#calPixelX090'),py=$('#calPixelY090');
 for(const o of targets)objectSelect.add(new Option(o.name,o.id,false,o.id===draft.target));
 for(const o of projectors)pjSelect.add(new Option(o.name,o.id,false,draft.projectors.includes(o.id)));
 let triangles=calTriangles090(target()),hit=[];
 const picked=()=>draft.points.find(p=>p.id===pointId);
 const selectedPj=()=>projectors.find(o=>o.id===lineupPj.value);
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
  draft.points.forEach((p,i)=>{
   const [x,y]=screen(view(p.xyz));g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fillStyle=p.id===pointId?'#ffc374':'#78e0e6';g.fill();g.font='13px sans-serif';g.fillText('P'+(i+1),x+8,y-5)
  })
 }
 function showPoint(){
  const point=picked(),pj=selectedPj(),last=draft.results.find(r=>r.projector===pj?.id&&r.point===pointId);
  for(let i=0;i<3;i++)$('#calCoord090_'+i).value=point?.xyz[i].toFixed(5)??'';
  px.value=last?Math.round(last.pixel[0]):'';py.value=last?Math.round(last.pixel[1]):'';
  $('#calEdit090').disabled=$('#calRemove090').disabled=!point;
  $('#calLineup090').disabled=!point||!pj;
  if(last)status.textContent=pj.name+' · '+last.method+' · '+last.pixel.map(Math.round).join(', ')+' px'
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
  if(busy||draft.points.length>=128)return;
  const r=cv.getBoundingClientRect(),at=[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height];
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
  finally{busy=false;for(const el of controls)el.disabled=false;$('#modalOK').disabled=false;if(status.isConnected)$('#calLineup090').disabled=!picked()||!selectedPj()}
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
 $('#calLineup090').onclick=run(async()=>{
  const pt=picked(),pj=selectedPj(),pixel=[px.valueAsNumber,py.valueAsNumber];
  if(!pt||!pj||!pixel.every(x=>Number.isInteger(x)&&x>=0))throw Error('Выбери проектор, точку и координаты растра.');
  const {ep,key,points,projectors:remotePjs,...payload}=await plan();
  if(!ready||ready.key!==key||JSON.stringify(ready.identity)!==JSON.stringify(payload.identity))throw Error('Сначала проверь и перенеси точки в этот Stage.');
  if(!confirm('Записать QuickCal для '+pj.name+' в '+payload.identity[0]+' на '+pixel.join(', ')+' px?'))return;
  const r=await iceSend0528(ep,{...payload,op:'calLineup090',projectors:[remotePjs[draft.projectors.indexOf(pj.id)]],points:points.filter(x=>x.name===pt.id),pixel,confirm:true});
  checkSession();
  if(r.status!=='LINEUP_CONFIRMED')throw Error(feedError0534(r));
  draft.results=draft.results.filter(x=>x.projector!==pj.id||x.point!==pt.id);
  draft.results.push({point:pt.id,projector:pj.id,projectorUid:r.projector.uid,identity:payload.identity,pixel:r.pixel,method:r.projector.method,pose:{position:r.projector.position,rotation:r.projector.rotation,aim:r.projector.aim,throw:r.projector.throw,shift:r.projector.shift,lineups:r.projector.lineups,required:r.projector.required}});
  save();status.textContent='QuickCal подтверждён: '+pj.name+' · '+r.pixel.join(', ')+' px'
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
