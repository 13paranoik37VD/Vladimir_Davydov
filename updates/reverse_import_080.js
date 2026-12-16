 // D3PB_REVERSE_IMPORT_080_BEGIN
 // A technical import is a new local project, never a remote writer.
 const technicalVector080=(a,n,limit=100000)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=limit);
 const technicalRaster080=a=>technicalVector080(a,2,1000000)&&a.every(v=>Number.isSafeInteger(v)&&v>0);
 const technicalResource080=r=>r&&typeof r.uid==='string'&&r.uid.length>0&&r.uid.length<=240&&typeof r.path==='string'&&r.path.length>0&&r.path.length<=2048;
 function technicalSnapshotData080(s){
  if(!s||s.schema!==2||s.scope!=='technical-read-only'||!['OK','PARTIAL'].includes(s.status)||!Array.isArray(s.identity)||s.identity.length!==3||!s.identity.every(v=>typeof v==='string'&&v.length>0&&v.length<=2048))throw Error('Недействительный технический снимок');
  const limits={stage:4500,mappings:1500,machines:32,errors:2000,limitations:100};
  for(const [k,n] of Object.entries(limits))if(!Array.isArray(s[k])||s[k].length>n)throw Error('Недействительный список '+k);
  // Only the native technical read contract is stored. Never import arbitrary
  // project data, media assets, tracks or user-defined object properties.
  const allowed=new Set('uid path name kind resolution position rotation scale parent mesh vertices world uv topology note triangleCount faces aim throw shift screens calibrationProtected maskPath mode filtering clipOutsideRegion feed hostname role heads head rects rect screenRect sourceUid sourcePath outputRect locked contentMode where message size anchor lock pixelBorder eyePoint combineScreens enableWarp followCamera'.split(' '));
  function copy(v,depth=0){
   if(depth>14)throw Error('Слишком вложенный снимок');
   if(v===null||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v))return v;
   if(typeof v==='string'){if(v.length>4096)throw Error('Слишком длинное техническое поле');return v}
   if(Array.isArray(v)){if(v.length>50000)throw Error('Слишком большой список');return v.map(x=>copy(x,depth+1))}
   if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([k])=>allowed.has(k)).map(([k,x])=>[k,copy(x,depth+1)]));
   throw Error('Некорректное техническое поле')
  }
  const clean={schema:2,scope:s.scope,status:s.status,identity:s.identity.slice(),stage:copy(s.stage),mappings:copy(s.mappings),machines:copy(s.machines),errors:copy(s.errors),limitations:copy(s.limitations),activeFeed:copy(s.activeFeed??null)};
  if(JSON.stringify(clean).length>30000000)throw Error('Технический снимок слишком велик');
  return clean
 }
 function reverseTechnical080(snapshot,units='unknown'){
  if(!['unknown','pixels','normalized'].includes(units))throw Error('Укажи единицы screenRect');
  const s=technicalSnapshotData080(snapshot),p=blank(),issues=[],row=(area,status,name,message)=>issues.push({area,status,name,message});
  p.name=('Designer — '+s.identity[0]+' · импорт').slice(0,100);
  const links=new Map(),seen=new Set(),names=new Set(),stage=s.stage;
  const validModel=r=>{
   const m=r.mesh;
   return m?.topology==='INDEX_TRIPLES'&&Array.isArray(m.vertices)&&m.vertices.length>0&&m.vertices.length<=50000&&Array.isArray(m.faces)&&m.faces.length>0&&m.faces.length<=40000&&m.faces.length===m.triangleCount&&m.vertices.every(v=>technicalVector080(v.world,3)&&technicalVector080(v.uv,2))&&m.faces.every(f=>Array.isArray(f)&&f.length===3&&new Set(f).size===3&&f.every(i=>Number.isInteger(i)&&i>=0&&i<m.vertices.length))
  };
  for(const r of stage){
   const name=typeof r?.name==='string'?r.name:'';
   if(!technicalResource080(r)||stage.filter(t=>t?.uid===r.uid).length!==1||seen.has(r.uid)||!name.trim()||name.length>100||names.has(name.toLowerCase())||!technicalRaster080(r.resolution)||p.objects.length>=1500){row('Stage','CONFLICT',name,'UID, имя, растр или лимит — сохранено в исходном снимке');continue}
   seen.add(r.uid);names.add(name.toLowerCase());let o;
   if(['led','surface'].includes(r.kind)&&validModel(r)){
    const pos=r.mesh.vertices[0].world.slice(),vertices=r.mesh.vertices.map(v=>v.world.map((n,i)=>n-pos[i]));
    if(vertices.some(v=>!technicalVector080(v,3))){row('Stage','PARTIAL',name,'Геометрия вне диапазона редактора');continue}
    o=make('model',name,{pos,rot:[0,0,0],scale:1,vertices,uvs:r.mesh.vertices.map(v=>v.uv),faces:r.mesh.faces.map(f=>f.map(i=>[i,i])),hasUV:true,mapped:true,pxW:r.resolution[0],pxH:r.resolution[1],exportRole0517:r.kind});
    row('Stage','IMPORTED',name,'Мировые вершины и UV; исходная иерархия сохранена отдельно')
   }else if(r.kind==='projector'&&technicalVector080(r.position,3)&&technicalVector080(r.aim,3)&&Math.hypot(...r.aim.map((v,i)=>v-r.position[i]))>1e-6&&technicalVector080(r.rotation,3)&&Math.abs(r.rotation[2])<=360&&technicalVector080(r.shift,2,150)&&Number.isFinite(r.throw)&&r.throw>=.1&&r.throw<=20){
    o=make('projector',name,{pos:r.position.slice(),aim:r.aim.slice(),rot:r.rotation.slice(),roll:r.rotation[2],throw:r.throw,shiftX:r.shift[0],shiftY:r.shift[1],pxW:r.resolution[0],pxH:r.resolution[1],targetIds058:[]});
    row('Stage','PARTIAL',name,'Положение и оптика; QuickCal, warp и Blend не восстанавливались')
   }else{row('Stage','UNSUPPORTED',name,'Недоступны проверенные грани, UV, мировые координаты или параметры проектора; без фиктивной плоскости');continue}
   p.objects.push(o);links.set(r.uid,{id:o.id,path:r.path,kind:r.kind})
  }
  for(const r of stage){const link=links.get(r.uid);if(!link||r.kind!=='projector')continue;const o=p.objects.find(x=>x.id===link.id),target=(r.screens||[]).map(t=>links.get(t.uid)).filter((t,i)=>t&&t.path===r.screens[i].path);o.targetIds058=[...new Set(target.map(t=>t.id))];if(target.length!==(r.screens||[]).length||!r.screens?.length)row('Stage','PARTIAL',r.name,'Часть целей не восстановлена')}
  const mappings=s.mappings.map(m=>{const targetIds=(m.screens||[]).flatMap(t=>{const l=links.get(t.uid);return l&&l.path===t.path?[l.id]:[]});row('Mapping','PARTIAL',m.name||m.uid,'Технический Mapping сохранён; без клипов, контента и неподтверждённого warp/масок');return {uid:m.uid,targetIds}});
  // Physical routing remains a local planning view. All original native
  // FeedRects, including GUI/unsupported rotations or warps, are stored in s.
  p.server.count=Math.max(1,s.machines.length);
  p.server.outputs=Math.max(1,...s.machines.flatMap(m=>(m.feed?.heads||[]).map(h=>Number.isInteger(h.head)&&h.head>0&&h.head<=31?h.head:0)));
  const overrides=[],tiles=[],routes=[],rectKeys=new Set(),feedIds=s.machines.map(m=>m.feed?.uid).filter(Boolean);
  for(const [i,m] of s.machines.entries()){
   const f=m.feed,heads=new Map();
   if(!technicalResource080(m)||!technicalResource080(f)||feedIds.filter(x=>x===f.uid).length!==1){row('Feeds','CONFLICT',m.name||m.uid,'Machine / Feed Scene отсутствует или неоднозначна');continue}
   for(const h of f.heads||[]){
    if(!Number.isInteger(h.head)||h.head<=0||h.head>p.server.outputs||!technicalRaster080(h.resolution)||h.resolution.some(x=>x>32768)||(f.heads||[]).filter(x=>x.head===h.head).length!==1)continue;
    const out=i*p.server.outputs+h.head-1;heads.set(h.head,{...h,out});
    routes.push({server:i+1,out:h.head,machineUid:m.uid,feedUid:f.uid,head:h.head,raster:h.resolution.slice()});overrides.push((i+1)+'.'+h.head+'='+h.resolution.join('x'))
   }
   for(const r of f.rects||[]){
    const h=heads.get(r.head),l=links.get(r.sourceUid),o=l&&p.objects.find(x=>x.id===l.id),name=r.uid||'FeedRect',key=f.uid+':'+name;
    const reject=message=>row('Feeds','PARTIAL',name,message+'; сохранено без изменений в исходном снимке');
    if(!technicalResource080({uid:r.uid,path:f.path})||rectKeys.has(key)||!h||r.head===0||/gui|desktop|operator|control monitor|internal display|built-in|laptop|управлен|встроенн/i.test(h.name||'')){reject('GUI, неизвестный head или UID');continue}
    rectKeys.add(key);
    if(!o||l.path!==r.sourcePath||!isFeedSource(o)||r.rotation!==0||r.maskPath!==''||r.contentMode!==0||units==='unknown'||!technicalVector080(r.rect,4,1000000)||!technicalVector080(r.screenRect,4,1000000)){reject('Неподдерживаемый источник/rotation/mask/mode или не подтверждены единицы');continue}
    const full=resolution(o),src=r.screenRect.map((x,j)=>units==='normalized'?x*full[j%2]:x),dst=r.rect;
    const snap=a=>a.map(x=>Math.abs(x-Math.round(x))<=1e-6?Math.round(x):NaN),[sx,sy,w,hg]=snap(src),[x,y,dw,dh]=snap(dst);
    if(![sx,sy,w,hg,x,y,dw,dh].every(Number.isSafeInteger)||Math.min(sx,sy,x,y)<0||w<=0||hg<=0||w!==dw||hg!==dh||sx+w>full[0]||sy+hg>full[1]||x+w>h.resolution[0]||y+hg>h.resolution[1]||o.type==='projector'&&(sx||sy||x||y||w!==full[0]||hg!==full[1]||w!==h.resolution[0]||hg!==h.resolution[1])){reject('Растр, масштабирование, дробные пиксели или crop нельзя представить без изменения');continue}
    tiles.push({key,id:o.id,sx,sy,w,h:hg,x,y,out:h.out,fullW:full[0],fullH:full[1]});row('Feeds','IMPORTED',name,'Точный локальный пиксельный прямоугольник; не проверка кабелей')
   }
  }
  p.feedLayout=tiles;p.feedRaster080=overrides.join('; ');
  // Never run Auto Pack on an imported project; missing tiles are unassigned.
  p.technicalImport080={schema:1,snapshot:s,units,links:[...links].map(([uid,l])=>({uid,...l})),mappings,routes,issues};
  return p
 }
 function importedWriteGuard080(p,q){
  if(p?.technicalImport080&&!['probe','version','technicalRead080','feedInventory0534','iceAudit0528','iceCapabilities0531','projectorAudit051'].includes(q.op))throw Error('Импортированный технический проект: запись в Designer заблокирована до отдельной приёмки обратного Build/Sync.');
 }
 function importedReport080(p){
  const t=p.technicalImport080;if(!t)return;
  const m=t.snapshot.mappings,f=t.snapshot.machines;
  modal('Импорт Designer · исходные технические данные','<p>Запись в Designer заблокирована. Нативные данные сохранены даже для неподдерживаемой геометрии, Mapping и FeedRect.</p><details open><summary>Mapping · '+m.length+'</summary><pre style="white-space:pre-wrap">'+safe(m.map(x=>x.name+' · '+x.kind+' · '+(x.resolution||[]).join('×')+' · '+(x.screens||[]).map(y=>y.name).join(', ')).join('\n'))+'</pre></details><details><summary>Machine / Feed Scene · '+f.length+'</summary><pre style="white-space:pre-wrap">'+safe(f.map(x=>x.name+' · '+(x.feed?.name||'—')+'\n'+(x.feed?.rects||[]).map(r=>'Head '+r.head+' · '+r.sourcePath+' · '+JSON.stringify(r.screenRect)+' → '+JSON.stringify(r.rect)).join('\n')).join('\n'))+'</pre></details><details open><summary>Отчёт</summary><pre style="white-space:pre-wrap">'+safe(t.issues.map(r=>r.status+' · '+r.area+' · '+r.name+' · '+r.message).join('\n'))+'</pre></details><button id="nativeSnapshot080">Исходный JSON</button>',null,'Закрыть');
  $('#nativeSnapshot080').onclick=()=>originalDownload('Designer_technical_snapshot.json',JSON.stringify(t.snapshot,null,2),'application/json')
 }
 function installReverse080(){
  const previous=loadProject;loadProject=function(raw){const src=JSON.parse(raw),p=previous(raw);if(src.technicalImport080){
   const q=src.technicalImport080,s=technicalSnapshotData080(q.snapshot);
   if(q.schema!==1||!['unknown','pixels','normalized'].includes(q.units)||!['links','mappings','routes','issues'].every(k=>Array.isArray(q[k])&&q[k].length<=50000))throw Error('Повреждённые данные технического импорта');
   p.technicalImport080={schema:1,snapshot:s,units:q.units,links:clone(q.links),mappings:clone(q.mappings),routes:clone(q.routes),issues:clone(q.issues)}
  }return p};
  const old=send;send=function(p,q){importedWriteGuard080(project,q);return old(p,q)};
  const ice=iceSend0528;iceSend0528=function(ep,q){importedWriteGuard080(project,q);return ice(ep,q)};
  const bar=$('.engineering070');if(bar){const b=document.createElement('button');b.textContent='Импорт из Designer';b.onclick=openTechnicalSnapshot070;bar.append(b);const details=document.createElement('button');details.textContent='Данные импорта';details.onclick=()=>project.technicalImport080?importedReport080(project):say('Нет технического импорта в этом проекте','warn');bar.append(details)}
  const home=home300?.querySelector('.homeActions300');if(home){const b=document.createElement('button');b.textContent='Импорт из Designer…';b.onclick=()=>{home300.close();openTechnicalSnapshot070()};home.append(b)}
 }
 try{installReverse080()}catch(e){console.error('Reverse import initialization',e)}
 // D3PB_REVERSE_IMPORT_080_END
