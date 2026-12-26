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
// Use the same frustum and ray intersection as the volume projection study.
function calVisibility090(o,local,projectors,tris){
 const pos=world(o,local);
 return projectors.filter(p=>{
  const delta=sub(pos,p.pos),distance=Math.hypot(...delta);
  return distance>1e-5&&coverageContains(p,pos)&&!calBlocked090(p.pos,mul(delta,1/distance),tris,distance-1e-5)
 }).map(p=>p.id)
}
function calRayMesh090(o,triangles=calTriangles090(o)){
 const faces=triangles.map(t=>t.map(p=>world(o,p))).map(([a,b,c])=>({a,e1:sub(b,a),e2:sub(c,a)}));
 function build(list){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const {a,e1,e2} of list)for(let k=0;k<3;k++){
   lo[k]=Math.min(lo[k],a[k],a[k]+e1[k],a[k]+e2[k]);
   hi[k]=Math.max(hi[k],a[k],a[k]+e1[k],a[k]+e2[k])
  }
  if(list.length<=12)return {lo,hi,list};
  const ext=sub(hi,lo),axis=ext.indexOf(Math.max(...ext));
  const centre=t=>t.a[axis]+(t.e1[axis]+t.e2[axis])/3;
  list.sort((a,b)=>centre(a)-centre(b));
  const mid=list.length>>1;
  return {lo,hi,left:build(list.slice(0,mid)),right:build(list.slice(mid))}
 }
 if(faces.length>32)faces.tree=build([...faces]);
 return faces
}
function calBlocked090(origin,dir,faces,limit){
 function hit(node){
  let near=0,far=limit;
  for(let i=0;i<3;i++){
   const a=node.lo[i]-origin[i]-1e-7,b=node.hi[i]-origin[i]+1e-7;
   if(Math.abs(dir[i])<1e-14){if(a>0||b<0)return false;continue}
   near=Math.max(near,Math.min(a/dir[i],b/dir[i]));
   far=Math.min(far,Math.max(a/dir[i],b/dir[i]));
   if(near>far)return false
  }
  return node.list?rayHit0515(origin,dir,node.list,limit):hit(node.left)||hit(node.right)
 }
 return faces.tree?hit(faces.tree):rayHit0515(origin,dir,faces,limit)
}
// Clip in homogeneous projector coordinates. Interpolate local XYZ before dividing by depth.
function calSamples090(o,ps,triangles){
 const cameras=ps.map(p=>{
  const basis=projectorBasis(p);
  if(!basis)return null;
  const {f,r,u}=basis;
  function project(xyz){
   const d=sub(world(o,xyz),p.pos),z=dot(d,f);
   return [dot(d,r)*2*p.throw-z*p.shiftX/50,dot(d,u)*2*p.throw*p.pxW/p.pxH-z*p.shiftY/50,z]
  }
  function clip(poly){
   let points=poly.map(xyz=>({xyz,v:project(xyz)}));
   for(const plane of [v=>v[2]-1e-5,v=>v[2]+v[0],v=>v[2]-v[0],v=>v[2]+v[1],v=>v[2]-v[1]]){
    const next=[];
    let a=points.at(-1),da=plane(a.v);
    for(const b of points){
     const db=plane(b.v);
     if((da<0)!==(db<0)){
      const xyz=add(a.xyz,mul(sub(b.xyz,a.xyz),da/(da-db)));
      next.push({xyz,v:project(xyz)})
     }
     if(db>=0)next.push(b);
     a=b;da=db
    }
    if(next.length<3)return [];
    points=next
   }
   return points.map(p=>p.xyz)
  }
  return {project,clip}
 }).filter(Boolean);
 const cells=new Map();
 function sample(poly,camera,key,steps){
  if(poly.length<3)return;
  const centre=mul(poly.reduce((a,b)=>add(a,b),[0,0,0]),1/poly.length);
  for(let i=0;i<poly.length;i++)for(let j=0;j<=steps;j++){
   const edge=add(poly[i],mul(sub(poly[(i+1)%poly.length],poly[i]),j/steps));
   const xyz=add(centre,mul(sub(edge,centre),j===steps?0:.96));
   const [x,y,z]=camera.project(xyz);
   const cell=key+':'+Math.round(x/z*10)+':'+Math.round(y/z*10);
   if(!cells.has(cell)||cells.get(cell).z>z)cells.set(cell,{xyz,z})
  }
 }
 for(const triangle of triangles){
  const pieces=cameras.map(c=>c.clip(triangle));
  for(let i=0;i<pieces.length;i++){
   if(!pieces[i].length)continue;
   sample(pieces[i],cameras[i],String(i),triangles.length<200?6:1);
   for(let j=i+1;j<pieces.length;j++)if(pieces[j].length){
    sample(cameras[j].clip(pieces[i]),cameras[i],i+'/'+j,3)
   }
  }
 }
 return [...cells.values()].map(point=>point.xyz)
}
function calAutoPoints090(o,ps,triangles,count=6,existing=[]){
 const rays=calRayMesh090(o,triangles),unique=new Map();
 for(const xyz of calSamples090(o,ps,triangles))unique.set(xyz.map(n=>Math.round(n*1e6)).join(','),xyz);
 const visible=xyz=>calVisibility090(o,xyz,ps,rays);
 const items=[...unique.values()].map(xyz=>({xyz,projectors:visible(xyz)})).filter(p=>p.projectors.length);
 const chosen=existing.map(p=>({...p,projectors:visible(p.xyz)}));
 const distance=(a,b)=>Math.hypot(...sub(a.xyz,b.xyz));
 const pools=ps.map(({id})=>{
  const pool=items.filter(p=>p.projectors.includes(id));
  const span=Math.hypot(...[0,1,2].map(i=>{
   const coords=pool.map(p=>p.xyz[i]);
   return pool.length?Math.max(...coords)-Math.min(...coords):0
  }));
  const pj=ps.find(p=>p.id===id),basis=projectorBasis(pj);
  const projected=new Map();
  if(basis)for(const point of [...pool,...chosen.filter(p=>p.projectors.includes(id))]){
   const delta=sub(world(o,point.xyz),pj.pos),z=dot(delta,basis.f);
   projected.set(point.xyz,[dot(delta,basis.r)/z,dot(delta,basis.u)/z])
  }
  return {id,pool,span,projected}
 }).sort((a,b)=>a.pool.length-b.pool.length);
 const rows=id=>chosen.filter(p=>p.kind!=='C'&&p.projectors.includes(id));
 // Alternate projectors. Score separation relative to each visible footprint.
 for(let pass=0;pass<count;pass++){
  for(const {id,pool,span,projected} of pools){
   const current=rows(id);
   if(current.length>=count||chosen.length>=104||!span)continue;
   const needed=new Set(pools.filter(q=>rows(q.id).length<count).map(q=>q.id));
   let best,high=0;
   for(const p of pool){
    const gap=Math.min(span,...chosen.map(q=>distance(p,q)));
    if(gap<Math.max(.00001,span*.065))continue;
    const spread=Math.min(span,...current.map(q=>distance(p,q)));
    const shared=p.projectors.filter(key=>needed.has(key)).length;
    // Favor non-collinear anchors in the projector image as well as on the mesh.
    let shape=1;
    if(current.length>=2){
     const [a,b]=current.slice(0,2).map(q=>projected.get(q.xyz)),c=projected.get(p.xyz);
     const dx=b[0]-a[0],dy=b[1]-a[1];
     const ratio=Math.abs(dx*(c[1]-a[1])-dy*(c[0]-a[0]))/Math.max(1e-12,dx*dx+dy*dy);
     if(current.length===2)shape=Math.min(1,ratio*3)
    }
    const score=shape*(spread+.25*gap)*(1+.45*(shared-1));
    if(score>high){high=score;best=p}
   }
   if(best)chosen.push({...best,kind:'P'})
  }
 }
 // One independent check per sampled seam, reusing multi-way intersections.
 const pairs=new Map();
 for(const p of items)for(let i=0;i<p.projectors.length;i++)for(const b of p.projectors.slice(i+1)){
  const a=p.projectors[i],key=JSON.stringify([a,b]);
  if(!pairs.has(key))pairs.set(key,{a,b,pool:[]});
  pairs.get(key).pool.push(p)
 }
 for(const {a,b,pool} of pairs.values()){
  if(chosen.length>=128)break;
  if(chosen.some(p=>p.kind==='C'&&p.projectors.includes(a)&&p.projectors.includes(b)))continue;
  const minGap=.05*Math.min(...pools.filter(q=>q.id===a||q.id===b).map(q=>q.span));
  let best,high=Math.max(1e-5,minGap);
  for(const p of pool){
   const gap=Math.min(...chosen.map(q=>distance(p,q)));
   if(gap>high){high=gap;best=p}
  }
  if(best)chosen.push({...best,kind:'C'})
 }
 return chosen.slice(existing.length)
}
function calSeams090(plan,visibility){
 const out=[];
 for(let i=0;i<plan.projectors.length;i++)for(let j=i+1;j<plan.projectors.length;j++){
  const a=plan.projectors[i],b=plan.projectors[j],shared=plan.points.filter(p=>p.kind==='C'&&(visibility.get(p.id)||[]).includes(a)&&(visibility.get(p.id)||[]).includes(b));
  const common=plan.points.some(p=>(visibility.get(p.id)||[]).includes(a)&&(visibility.get(p.id)||[]).includes(b));
  if(!common)continue;
  const errors=shared.map(p=>{const x=plan.measurements?.[p.id]?.[a],y=plan.measurements?.[p.id]?.[b];return isPoint090(x)&&isPoint090(y)?1000*Math.hypot(...sub(x,y)):null});
  out.push({a,b,total:shared.length,measured:errors.filter(x=>x!==null).length,max:errors.some(x=>x!==null)?Math.max(...errors.filter(x=>x!==null)):null,pass:!!shared.length&&errors.every(x=>x!==null&&x<=20)})
 }
 return out
}
const isPoint090=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=100000);
function readCal090(data,objects){
 const ids=new Set(objects.map(o=>o.id));
 if(!data||!ids.has(data.target))return null;
 const validId=id=>typeof id==='string'&&/^d3pbq_[0-9a-f]{24}$/.test(id);
 const ids090=new Set(),points=[];
 for(const p of (Array.isArray(data.points)?data.points:[]).slice(0,128)){
  if(!p||!validId(p.id)||ids090.has(p.id)||!isPoint090(p.xyz))continue;
  ids090.add(p.id);points.push({id:p.id,xyz:p.xyz.slice(),kind:p.kind==='C'?'C':'P'})
 }
 const projectors=[...new Set(Array.isArray(data.projectors)?data.projectors.filter(id=>objects.some(o=>o.id===id&&o.type==='projector')):[])].slice(0,32);
 const results=(Array.isArray(data.results)?data.results:[]).filter(r=>r&&projectors.includes(r.projector)&&ids090.has(r.point)&&Array.isArray(r.pixel)&&r.pixel.length===2&&r.pixel.every(Number.isFinite)&&typeof r.method==='string'&&typeof r.projectorUid==='string'&&Array.isArray(r.identity)&&r.identity.length===3&&r.identity.every(x=>typeof x==='string')).slice(0,4096);
 const locks=(Array.isArray(data.locks)?data.locks:[]).filter(id=>projectors.includes(id));
 const measurements={};
 for(const p of points.filter(p=>p.kind==='C'))for(const id of projectors){const v=data.measurements?.[p.id]?.[id];if(isPoint090(v))(measurements[p.id]??={})[id]=v.slice()}
 return {target:data.target,points,projectors,results,locks,measurements,progress:Array.isArray(data.progress)?data.progress.filter(r=>r&&projectors.includes(r.id)&&Number.isInteger(r.done)&&Number.isInteger(r.required)&&typeof r.auto==='boolean').slice(0,32):[]}

}
function openCal090(){
 const owner=project,targets=owner.objects.filter(o=>o.type!=='projector'&&mesh(o,false).length);
 const projectors=owner.objects.filter(o=>o.type==='projector');
 if(!targets.length||!projectors.length){say('Добавь поверхность или OBJ и хотя бы один проектор.','warn');return}
 let draft=readCal090(owner.universalCal090,owner.objects)||{target:targets[0].id,points:[],projectors:[],results:[]};
 if(!targets.some(o=>o.id===draft.target))draft={target:targets[0].id,points:[],projectors:[],results:[]};
 draft.locks??=[];draft.measurements??={};draft.progress??=[];
 let pitch=-20,yaw=30,pointId=draft.points[0]?.id,ready=null,busy=false,visibility=new Map();
 const target=()=>targets.find(o=>o.id===draft.target);
 const endpoint=()=>({host:$('#calHost090').value.trim(),port:Number($('#calPort090').value)});
 let ep={host:'',port:80};try{Object.assign(ep,JSON.parse(localStorage.getItem('d3pb-endpoint')||'{}'))}catch{}
 modal('Универсальная калибровка','<div class="formgrid"><label>Объект<select id="calTarget090"></select></label><label>Проекторы<select multiple size="4" id="calProjectors090"></select></label></div>'+
  '<div class="row"><label>Поворот <input type="range" min="-180" max="180" value="30" id="calYaw090"></label><label>Наклон <input type="range" min="-90" max="90" value="-20" id="calPitch090"></label></div>'+
  '<div class="row"><label>P / PJ <input type="number" id="calCount090" min="4" max="16" step="1" value="6"></label><button id="calAuto090">Автоматические точки</button><label>Тип новой точки <select id="calKind090"><option value="P">P · опорная</option><option value="C">C · контрольная</option></select></label></div>'+
  '<p id="calVisibility090"></p><p id="calWorld090"></p>'+
  '<p>Щёлкни по поверхности, чтобы добавить точку. XYZ ниже в локальных метрах объекта.</p><canvas id="calMesh090" width="720" height="330" style="width:100%;height:auto;background:#111922;border:1px solid #536470"></canvas>'+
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
  '<details class="section" open><summary>Состояние и защита калибровки</summary><button id="calAudit090">Сверить все проекторы</button><button id="calLock090">Блокировка выбранного PJ</button><div id="calProgress090"></div></details>'+
  '<details class="section"><summary>Контроль стыков и Dynamic Blend</summary><p>Выбери независимую C и проектор. Укажи измеренный XYZ попадания в мировых метрах.</p><div class="row">'+['X','Y','Z'].map((a,i)=>'<label>'+a+' <input id="calMeasure090_'+i+'" type="number" step=".001"></label>').join('')+'<button id="calMeasure090">Сохранить измерение C</button></div><div id="calSeams090"></div><button id="calBlend090">Проверить и применить Dynamic Blend</button></details>'+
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
 // Only replace unsaved proposals. Never recycle a transferred or manually edited reference.
 const generated=new Set();
 const coincides=(xyz,except)=>draft.points.some(p=>p.id!==except&&Math.hypot(...sub(p.xyz,xyz))<1e-5);
 function duplicateWarning(){status.textContent=document.documentElement.lang==='en'?'A marker already exists here.':'В этой позиции уже есть метка.'}
 const selectedPj=()=>projectors.find(o=>o.id===lineupPj.value);
 const isLocked=()=>draft.locks.includes(selectedPj()?.id),geometryLocked=()=>draft.locks.length>0;
 const selectedProjectors=()=>projectors.filter(p=>draft.projectors.includes(p.id));
 function updateVisibility(){
  const rays=calRayMesh090(target(),triangles);
  const ps=selectedProjectors();
  visibility=new Map(draft.points.map(p=>[p.id,calVisibility090(target(),p.xyz,ps,rays)]))
 }
 function safePointEdit(){if(geometryLocked()){status.textContent='Калибровка защищена. Для изменения опорных точек сначала снимите блокировку.';return false}return true}
 function renderProgress(){
  const progress=$('#calProgress090'),seams=$('#calSeams090');
  progress.replaceChildren();
  for(const p of selectedProjectors()){
   const r=draft.progress.find(r=>r.id===p.id),planned=draft.points.filter(t=>t.kind!=='C'&&(visibility.get(t.id)||[]).includes(p.id)).length;
   const node=document.createElement('p');node.textContent=p.name+' · P в зоне '+planned+' · '+(r?r.done+'/'+r.required+' плановых P · '+(r.auto?'решение есть':'не решено'):'нет сверки')+(draft.locks.includes(p.id)?' · защищён':'');progress.append(node)
  }
  $('#calLock090').textContent=isLocked()?'Снять блокировку PJ':'Заблокировать выбранный PJ';
  seams.replaceChildren();
  for(const row of calSeams090(draft,visibility)){
   const node=document.createElement('p'),name=id=>projectors.find(p=>p.id===id)?.name;
   node.textContent=name(row.a)+' / '+name(row.b)+' · C '+row.measured+'/'+row.total+' · '+(row.max===null?'нет замеров':row.max.toFixed(1)+' мм')+' · '+(row.pass?'в допуске':'требует проверки');seams.append(node)
  }
 }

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
 const protectedInputs=[objectSelect,pjSelect,pointSelect,lineupPj,$('#calAuto090'),$('#calKind090'),$('#calLock090'),$('#calAudit090'),$('#calMeasure090'),$('#calBlend090'),$('#calHost090'),$('#calPort090'),$('#calEdit090'),$('#calRemove090'),$('#calTransfer090'),$('#calOpenEditor090'),$('#calCloseEditor090'),$('#calRead090')];
 let liveCursor=null,cursorRequest=null,nextPixel=null,cursorHeartbeat=null;
 function cursorControls(){
  cursorStart.disabled=Boolean(liveCursor)||!picked()||!selectedPj()||isLocked()||picked()?.kind==='C';
  cursorStop.disabled=!liveCursor;
  for(const el of protectedInputs)el.disabled=Boolean(liveCursor);
  $('#calEdit090').disabled=Boolean(liveCursor)||!picked()||geometryLocked();
  $('#calRemove090').disabled=Boolean(liveCursor)||!picked()||geometryLocked();
  $('#calOpenEditor090').disabled=Boolean(liveCursor)||isLocked()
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
  const boxes=screenPoints.map(([x,y])=>[x-5,y-5,x+5,y+5]);
  function label(text,x,y){
   const w=g.measureText(text).width+4;
   for(let r=9;r<360;r+=16)for(let a=0;a<16;a++){
    const left=Math.round(x+Math.cos(a*Math.PI/8)*r)-(a>4&&a<12?w:0);
    const top=Math.round(y+Math.sin(a*Math.PI/8)*r)-8;
    if(left<0||top<0||left+w>cv.width||top+16>cv.height)continue;
    if(boxes.some(([l,t,h,b])=>left<h&&left+w>l&&top<b&&top+16>t))continue;
    boxes.push([left,top,left+w,top+16]);
    if(r>10){g.strokeStyle='#929292';g.beginPath();g.moveTo(x,y);g.lineTo(left+w/2,top+8);g.stroke()}
    g.save();g.fillStyle='#191919';g.fillRect(left,top,w,16);g.restore();g.fillText(text,left+2,top+13);return
   }
  }
  draft.points.forEach((p,i)=>{
   const [x,y]=screenPoints[i];g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fillStyle=p.id===pointId?'#ffc374':p.kind==='C'?'#ff8b89':'#78e0e6';g.fill();g.font='13px sans-serif';label((p.kind||'P')+(i+1),x,y)
  })
 }
 function showPoint(){
  const point=picked(),pj=selectedPj(),last=draft.results.find(r=>r.projector===pj?.id&&r.point===pointId);
  for(let i=0;i<3;i++)$('#calCoord090_'+i).value=point?.xyz[i].toFixed(5)??'';
  px.value=last?Math.round(last.pixel[0]):'';py.value=last?Math.round(last.pixel[1]):'';
  $('#calEdit090').disabled=$('#calRemove090').disabled=!point;
  $('#calLineup090').disabled=!point||!pj||isLocked()||point.kind==='C';
  const n=draft.points.findIndex(p=>p.id===pointId);
  pointHint.textContent=point&&pj?point.kind+(n+1)+' · '+pj.name+' · '+resolution(pj).join('×')+' px · метка Designer '+point.id+(last?' · сохранено '+last.pixel.map(Math.round).join(', ')+' px':' · ожидает совмещения'):'Выбери точку и проектор.';
  $('#calWorld090').textContent=point?'Мировые XYZ (м) · '+world(target(),point.xyz).map(x=>x.toFixed(3)).join(' / '):'';
  const names=(visibility.get(pointId)||[]).map(id=>projectors.find(p=>p.id===id)?.name);
  $('#calVisibility090').textContent=point?'Видимость по модели · '+(names.length?names.join(', '):'вне расчётного покрытия'):'Выбери точки для оценки видимости.';
  paintRaster();cursorControls();renderProgress()
 }
 function refresh(){
  updateVisibility();
  pointSelect.replaceChildren(...draft.points.map((p,i)=>new Option((p.kind||'P')+(i+1),p.id,false,p.id===pointId)));
  const prior=lineupPj.value;
  lineupPj.replaceChildren(...projectors.filter(p=>draft.projectors.includes(p.id)).map(p=>new Option(p.name,p.id,false,p.id===prior)));
  showPoint();redraw()
 }
 objectSelect.onchange=()=>{
  if(!safePointEdit()){objectSelect.value=draft.target;return}
  if(draft.points.length&&!confirm('Выбрать другой объект? Текущий локальный список точек будет заменён.')){objectSelect.value=draft.target;return}
  draft.target=objectSelect.value;draft.points=[];draft.results=[];draft.measurements={};draft.progress=[];pointId=null;ready=null;triangles=calTriangles090(target());refresh()
 };
 pjSelect.onchange=()=>{if(geometryLocked()){for(const op of pjSelect.options)op.selected=draft.projectors.includes(op.value);return}draft.progress=[];draft.projectors=[...pjSelect.selectedOptions].map(o=>o.value).slice(0,32);ready=null;refresh()};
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
  if(!nearest||!safePointEdit())return;
  if(coincides(nearest.xyz))return duplicateWarning();
  pointId='d3pbq_'+crypto.randomUUID().replaceAll('-','').slice(0,24);
  draft.progress=[];draft.points.push({id:pointId,xyz:nearest.xyz,kind:$('#calKind090').value});ready=null;refresh()
 };
 $('#calEdit090').onclick=()=>{
  const inputs=[0,1,2].map(i=>$('#calCoord090_'+i)),xyz=inputs.map(e=>e.valueAsNumber),point=picked();
  if(!safePointEdit()||!point||!isPoint090(xyz)||!pointOnMesh090(xyz,triangles)){status.textContent='Укажи XYZ точки на поверхности выбранной модели.';return}
  if(coincides(xyz,pointId))return duplicateWarning();
  generated.delete(pointId);
  draft.progress=[];point.xyz=xyz;delete draft.measurements[pointId];ready=null;draft.results=draft.results.filter(r=>r.point!==pointId);refresh()
 };
 $('#calRemove090').onclick=()=>{
  if(!safePointEdit())return;
  draft.progress=[];delete draft.measurements[pointId];
  draft.points=draft.points.filter(p=>p.id!==pointId);draft.results=draft.results.filter(r=>r.point!==pointId);
  pointId=draft.points[0]?.id;ready=null;refresh()
 };
 $('#calAuto090').onclick=()=>{
  if(!safePointEdit()||!draft.projectors.length){if(!draft.projectors.length)status.textContent='Сначала выбери проекторы.';return}
  try{
   const count=$('#calCount090').valueAsNumber;
   if(!Number.isInteger(count)||count<4||count>16)throw Error('Укажи от 4 до 16 точек.');
   const keep=draft.points.filter(p=>!generated.has(p.id)||draft.measurements[p.id]||draft.results.some(r=>r.point===p.id));
   const proposed=calAutoPoints090(target(),selectedProjectors(),triangles,count,keep);
   const next=proposed.map(p=>{
    const same=draft.points.find(q=>generated.has(q.id)&&p.kind===q.kind&&Math.hypot(...sub(p.xyz,q.xyz))<1e-5);
    return same||{id:'d3pbq_'+crypto.randomUUID().replaceAll('-','').slice(0,24),xyz:p.xyz,kind:p.kind}
   });
   const points=[...keep,...next];
   if(JSON.stringify(points)!==JSON.stringify(draft.points))draft.progress=[];
   draft.points=points;
   generated.clear();
   for(const p of next)generated.add(p.id);
   ready=null;pointId=draft.points[0]?.id;refresh();
   const short=selectedProjectors().filter(pj=>draft.points.filter(p=>p.kind!=='C'&&visibility.get(p.id)?.includes(pj.id)).length<count);
   const report='P: '+draft.points.filter(p=>p.kind!=='C').length+' · C: '+draft.points.filter(p=>p.kind==='C').length;
   const english=document.documentElement.lang==='en';
   status.textContent=report+(short.length?(english?' · Below target: ':' · Недостаточно опорных точек: ')+short.map(p=>p.name).join(', '):(english?' · Verify physical marks.':' · Проверь физические метки.'))
  }catch(e){status.textContent=e.message}
 };
 $('#calMeasure090').onclick=()=>{
  const pt=picked(),pj=selectedPj(),xyz=[0,1,2].map(i=>$('#calMeasure090_'+i).valueAsNumber);
  if(!pj||pt?.kind!=='C'||!isPoint090(xyz)){status.textContent='Выбери C, проектор и введи измеренный мировой XYZ.';return}
  (draft.measurements[pt.id]??={})[pj.id]=xyz;save();renderProgress()
 };
 async function plan(){
  generated.clear();
  if(project.ice0528?.locked)throw Error('Сцена защищена Calibration Lock.');
  if(!draft.points.some(p=>p.kind!=='C')||!draft.projectors.length)throw Error('Расставь точки и выбери проекторы.');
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
   points:draft.points.filter(p=>p.kind!=='C').map(p=>({name:p.id,world:world(target(),p.xyz)}))}
 }
 function run(fn){return async()=>{
  if(busy)return;busy=true;const controls=[...box.querySelectorAll('input,button,select')];
  for(const el of controls)el.disabled=true;$('#modalOK').disabled=true;
  try{await fn()}catch(e){status.textContent=e.message;ready=null}
  finally{busy=false;for(const el of controls)el.disabled=false;$('#modalOK').disabled=false;if(status.isConnected){$('#calLineup090').disabled=!picked()||!selectedPj()||isLocked()||picked()?.kind==='C';cursorControls();if(liveCursor)raster.focus()}}
 }}
 async function auditAll(){
  const payload=await plan(),r=await iceSend0528(payload.ep,{op:'iceAudit0528',identity:payload.identity});
  checkSession();
  if(r.status!=='OK'||JSON.stringify(r.identity)!==JSON.stringify(payload.identity))throw Error('Проверка Stage не подтверждена.');
  const rows=payload.projectors.map(p=>r.projectors.find(x=>x.uid===p.uid&&!x.error));
  const refs=(r.references||[]).filter(ref=>ref.parent===payload.surface.uid&&payload.points.some(p=>p.name===String(ref.name).toLowerCase()&&isPoint090(ref.world)&&Math.hypot(...sub(p.world,ref.world))<.001));
  const planned=payload.points.map(p=>({id:p.name.slice(6),projectors:(visibility.get(p.name)||[]).map(id=>rows[draft.projectors.indexOf(id)]?.name).filter(Boolean)}));
  const verified=iceLineupProgress0532(rows.filter(Boolean),planned,refs,r);
  draft.progress=rows.map((row,i)=>{
   const proof=verified.find(p=>p.name===row?.name);
   return row&&Number.isInteger(row.required)?{id:draft.projectors[i],done:proof?.done??0,required:Math.max(4,row.required),auto:!!row.auto}:null
  }).filter(Boolean);
  save();renderProgress();return {payload,audit:r}
 }
 $('#calAudit090').onclick=run(async()=>{await auditAll();status.textContent='Состояние проекторов считано из Designer.'});
 $('#calLock090').onclick=run(async()=>{
  const pj=selectedPj();if(!pj)throw Error('Выбери проектор.');
  if(isLocked()){
   if(!confirm('Снять локальную блокировку '+pj.name+'?'))return;
   draft.locks=draft.locks.filter(id=>id!==pj.id)
  }else{
   await auditAll();const r=draft.progress.find(x=>x.id===pj.id);
   if(!r?.auto||r.done<Math.max(4,r.required))throw Error('Designer ещё не подтвердил решение QuickCal.');
   draft.locks.push(pj.id)
  }
  save();refresh()
 });
 $('#calTransfer090').onclick=run(async()=>{
  const {ep,key,...payload}=await plan(),request={op:'calRefs090',...payload,editUnused:true};
  const preview=await iceSend0528(ep,request);checkSession();
  if(preview.status!=='REFS_PREVIEW')throw Error(feedError0534(preview));
  if(!confirm('Перенести точки в '+payload.identity[0]+'? Новых: '+preview.create.length+', уже есть: '+preview.existing.length+'; перемещений свободных P: '+(preview.move||[]).map(x=>x.name+' '+x.before.join('/')+' → '+x.after.join('/')).join(', ')))return;
  if(key!==calibrationKey())throw Error('План изменился после предпросмотра.');
  const result=await iceSend0528(ep,{...request,stamp:preview.stamp});checkSession();
  if(result.status!=='APPLIED'||result.references.length!==payload.points.length)throw Error(feedError0534(result));
  ready={key,identity:payload.identity};status.textContent='Designer подтвердил точки: '+result.references.length
 });
 $('#calBlend090').onclick=run(async()=>{
  const seams=calSeams090(draft,visibility);
  if(draft.projectors.length<2||!seams.length||seams.some(s=>!s.pass))throw Error('Сначала измерь независимые C во всех расчётных перекрытиях (допуск 20 мм).');
  const {payload,audit}=await auditAll();
  const remote=payload.projectors.map(p=>audit.projectors.find(r=>r.uid===p.uid&&!r.error));
  if(remote.some(r=>!r?.auto||r.lineups<Math.max(4,r.required)))throw Error('Заверши QuickCal всех проекторов.');
  const refByName=new Map(audit.references.filter(r=>r.parent===payload.surface.uid&&!r.error).map(r=>[r.name,r]));
  const jobs=remote.map((r,i)=>{
   const id=draft.projectors[i],include=seams.filter(s=>s.a===id||s.b===id).map(s=>payload.projectors[draft.projectors.indexOf(s.a===id?s.b:s.a)].uid);
   const pointUids=payload.points.filter(p=>(visibility.get(p.name)||[]).includes(id)).map(p=>refByName.get(p.name)?.uid);
   if(pointUids.length<Math.max(4,r.required)||pointUids.some(u=>!u))throw Error('Недостаточно проверенных P для '+r.name);
   return {uid:r.uid,include,pointUids}
  });
  const mode=remote[0];
  if(!confirm('Подтверди, что '+mode.name+' вручную установлен в Designer в Exclude, а общие C измерены на реальном объекте. Подготовить Dynamic Blend?'))return;
  const q={op:'calBlend090',identity:payload.identity,surfaceUid:payload.surface.uid,surfacePath:payload.surface.path,points:payload.points,modeSource:mode.uid,excludeMode:mode.blendMode,jobs};
  const preview=await iceSend0528(payload.ep,{...q,preview:true});
  if(preview.status!=='BLEND_PREVIEW'||!preview.digest)throw Error(feedError0534(preview));
  if(!confirm('Применить Dynamic Blend к '+jobs.length+' проекторам?'))return;
  if(localDesktop)await saveReportDisk('Universal_blend_090',{preview,seams});
  const result=await iceSend0528(payload.ep,{...q,preview:false,expectedDigest:preview.digest,expected:preview.before.map(({uid,blend,blendMode,blendList})=>({uid,blend,blendMode,blendList}))});
  if(result.status!=='APPLIED')throw Error(feedError0534(result));
  status.textContent='Dynamic Blend подтверждён в Designer. Проверь свет на площадке.'
 });
 cursorStart.onclick=run(async()=>{
  const pj=selectedPj(),point=picked();
  if(!pj||!point||isLocked()||point.kind==='C')throw Error('Выбери опорную точку и незаблокированный проектор.');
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
  const pj=selectedPj();if(!pj||open&&isLocked())throw Error('Выбери незаблокированный проектор.');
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
  const pj=selectedPj(),pt=picked();if(!pj||!pt||pt.kind==='C')throw Error('Выбери опорную точку и проектор.');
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
  draft.progress=draft.progress.filter(r=>r.id!==pj.id);
  save();showPoint()
 }
 $('#calLineup090').onclick=run(async()=>{
  const pt=picked(),pj=selectedPj(),pixel=[px.valueAsNumber,py.valueAsNumber];
  if(!pt||!pj||isLocked()||pt.kind==='C'||!pixel.every(x=>Number.isInteger(x)&&x>=0))throw Error('Выбери проектор, точку и координаты растра.');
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
