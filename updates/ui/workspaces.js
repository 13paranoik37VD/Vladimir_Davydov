// Functions run inside the Hybrid interface closure and reuse the original controls.
function layout02(){
 const glyphs=['M12 2 2 7v10l10 5 10-5V7L12 2ZM2 7l10 5 10-5M12 12v10','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M3 5h6v5H3zM15 14h6v5h-6zM9 8h6v9M3 17h12','M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0','M4 10a8 8 0 0 1 14-4l2 3m0-6v6h-6M20 14a8 8 0 0 1-14 4l-2-3m0 6v-6h6'];
 [...tabs,sync].forEach((b,i)=>b.insertAdjacentHTML('afterbegin','<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="'+glyphs[i]+'"/></svg>'));
 const actions=$('.stage-actions'),header=$('header'),camera=document.createElement('select');
 const projects=[...tools.querySelectorAll('button')].find(b=>['Projects','Проекты','Мои проекты'].includes(b.textContent.trim()));
 if(projects){projects.textContent='Проекты';$('#projectName').after(projects);projects.after($('#save'))}
 const creation=document.createElement('div');
 creation.className='leftCreate080';
 for(const id of ['shapeMenu','addIce','addPJ']){
  const control=$('#'+id);if(control){control.classList.remove('d3pbHidden050');creation.append(control)}
 }
 $('#tree').before(creation);
 const css=document.createElement('style');css.textContent='body.hybrid.stage-tools-hidden .leftCreate080 #shapeMenu,body.hybrid.stage-tools-hidden .leftCreate080 #addIce,body.hybrid.stage-tools-hidden .leftCreate080 #addPJ{display:initial}body.hybrid .leftCreate080{display:flex;flex-wrap:wrap;gap:5px;padding:8px;border-bottom:1px solid var(--line)}.leftCreate080 button,.leftCreate080 select{max-width:100%;min-width:0}.leftCreate080 .command-label{display:none}body.hybrid > header{height:auto;min-height:55px;flex-wrap:wrap;flex-shrink:0}#designerConnection080{white-space:nowrap}header .brand{display:flex;align-items:center;gap:6px}header .brandmark{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}#modal.hyIce #modalCancel{order:-1;margin-right:auto}';document.head.append(css);
 camera.id='hyCamera';camera.setAttribute('aria-label','Вид сцены');
 const views=[...document.querySelectorAll('.viewbar [data-view]')];
 views.forEach((v,i)=>camera.add(new Option(['Перспектива','Сверху','Спереди','Сбоку'][i]||v.textContent,i)));
 camera.onchange=()=>views[camera.selectedIndex]?.click();
 $('.viewbar').prepend(camera);
 const align=()=>{const i=views.findIndex(v=>v.classList.contains('active'));if(i>=0)camera.selectedIndex=i};
 for(const v of views)new MutationObserver(align).observe(v,{attributes:true,attributeFilter:['class']});
 align();
 const saveState=document.createElement('span');saveState.id='saveState080';saveState.setAttribute('role','status');
 const refreshSaveState=()=>{
  const dirtyNow=String(!!workspaceUI080.dirty?.());
  if(saveState.dataset.dirty===dirtyNow)return;
  saveState.dataset.dirty=dirtyNow;
  saveState.title=dirtyNow==='true'?'Есть несохранённые изменения':'Нет несохранённых изменений';
  saveState.setAttribute('aria-label',saveState.title)
 };
 refreshSaveState();setInterval(refreshSaveState,350);
 const dock=()=>{
  if(body.classList.contains('hybrid')){$('#save').after(saveState,sync);sync.after(connection);bar.append(sub,actions)}
  else{tools.append(sync);bar.after(sub,actions)}
  requestAnimationFrame(resize)
 };
 dock();
 // Keep the command strip intact and show the secondary tools on a single row.
 const names={'SCENE OBJECTS':'Объекты','OBJECT INSPECTOR':'Свойства','PROJECTION OBJECTS':'Объекты проекции','PROJECTION INSPECTOR':'Параметры проекции','Scene objects':'Объекты','Object inspector':'Свойства','Scene Objects':'Объекты','Object Inspector':'Свойства','Projection targets':'Цели проекции','Projector optics':'Оптика','Local bridge':'Локально','Offline':'Автономно'};
 const relabel=el=>{for(const t of el.childNodes)if(t.nodeType===3&&Object.hasOwn(names,t.data.trim()))t.data=names[t.data.trim()]+' '};
 document.querySelectorAll('.heading,header .tag').forEach(el=>{relabel(el);new MutationObserver(()=>relabel(el)).observe(el,{childList:true,characterData:true,subtree:true})})
}
function sync02(mode,feed,apply){
 const block=apply.parentElement,summary=document.createElement('div'),flow=document.createElement('div'),rows=document.createElement('div');
 summary.className='hySummary';flow.className='hyFlow';rows.className='hyRows';
 const options=[...mode.options],local=()=>mode.value==='feeds'&&feed.value==='plan';
 const status=$('#status310');
 $('#connect050').open=false;
 if(!$('#host310').value)status.textContent='Для передачи выбери сервер в разделе подключения.';
 const first=box.querySelector('p');first.before(flow);first.textContent='Выбери объём переноса. Перед записью проверь проект и Stage.';
 block.insertBefore(rows,apply);block.insertBefore(summary,apply);
 const next=button(block,'Проверить подключение и сцену',review);next.className='primary hyNext';next.id='hyReview';
 const back=button(block,'К выбору разделов',reset);back.id='hyBack';
 const data=()=>[...box.querySelectorAll('input,select,textarea')].filter(e=>e.id&&!e.closest('.hyRows')).map(e=>[e.id,e.value,e.checked]);
 let checked='',pending=false,phase=0,report='';
 function step(i){
  phase=i;
  flow.innerHTML=['Выбор','Проверка','Результат'].map((t,j)=>'<span class="'+(i===j?'now':'')+'">'+(j+1)+' · '+t+'</span>').join('');
  next.hidden=i!==0||local();back.hidden=i===0;apply.hidden=!local()&&i!==1;
  rows.hidden=i!==0;summary.hidden=i===0;
  if(i===2)apply.hidden=true
 }
 function list(){
  const visible=project.objects.filter(o=>o.visible);
  const items={all:'Сцена, медиа, раскладка и шкала времени',stage:visible.length+' видимых объектов',mapping:visible.filter(o=>o.type!=='projector').length+' объектов помимо проекторов',media:mediaAssets().length+' материалов',timeline:(showData().timelines||[]).length+' шкал',feeds:feed.value==='plan'?'Только виртуальный план':feed.selectedOptions[0].textContent};
  rows.replaceChildren();
  for(const opt of options){
   const b=button(rows,'',()=>{mode.value=opt.value;mode.dispatchEvent(new Event('change',{bubbles:true}));if(opt.value==='feeds')$('#panel0534').open=true});
   b.className=opt.value===mode.value?'now':'';
   b.innerHTML='<span>'+(b.className?'◉':'○')+'</span><b>'+opt.textContent+'</b><small>'+items[opt.value]+'</small>'
  }
 }
 function reset(){
  if(pending)return;
  mode.hyReviewed=null;checked='';report='';list();step(0);
  if(!local())apply.textContent='Начать синхронизацию…'
 }
 function identity(e){
  if(!pending)return;
  mode.hyReviewed=e.detail;checked=JSON.stringify(data());
  summary.textContent='Проверено подключение · '+e.detail.identity.join(' / ')+'\n'+mode.selectedOptions[0].textContent+'\n'+(mode.value==='feeds'&&['machines','auto'].includes(feed.value)?'Физическое назначение требует отдельного подтверждения.':'Режим без записи на физические выходы.')+' Финальная проверка и подтверждение выполняются перед записью.';
  step(1)
 }
 async function review(){
  if(pending||apply.disabled)return;
  if(!$('#host310').value.trim()){$('#connect050').open=true;$('#host310').focus();return}
  pending=true;next.disabled=true;report='';summary.hidden=false;summary.textContent='Проверяю подключение и активную сцену…';
  try{await mode.hyProbe()}finally{
   pending=false;next.disabled=false;
   if(!mode.hyReviewed){summary.hidden=false;summary.textContent=report||'Подключение не подтверждено. Проверь адрес.';$('#connect050').open=true}
   else if(checked!==JSON.stringify(data()))reset()
  }
 }
 mode.addEventListener('hyIdentity',identity);
 mode.addEventListener('hyReport',e=>{
  const v=e.detail;if(v.status)report=[v.status,v.message].filter(Boolean).join(' · ')
 });
 const guarded=apply.onclick;
 apply.onclick=async()=>{
  if(pending||apply.disabled)return;
  if(!local()&&(!mode.hyReviewed||checked!==JSON.stringify(data()))){reset();return review()}
  pending=true;report='';rows.inert=true;back.disabled=true;
  try{await guarded()}finally{
   pending=false;rows.inert=false;back.disabled=false;
   summary.textContent=report||'Нет подтверждённого результата. Проверь журнал операций.';
   step(2);mode.hyReviewed=null
  }
 };
 box.addEventListener('change',()=>{if(!pending)reset()},{signal:dialogSignal.signal});
 box.addEventListener('input',()=>{if(!pending&&phase===1)reset()},{signal:dialogSignal.signal});
 reset()
}
function ice02(){
 const source=$('#iceSurface0528'),plan=source.hyPlan;
 const menu=document.createElement('div');menu.className='hySteps';
 const card=document.createElement('div');card.className='hyCard';
 const sections=[...box.children].filter(e=>e.matches('.section'));
 const headings=['Геометрия','Маркеры','Разметка','Сведение','Стыки'];
 const groups=['#iceSurface0528','#iceMapView0530','#iceDA0528','#iceHost0528','#iceCheckSave0528'].map(s=>sections.find(el=>el.querySelector(s)));
 const column=document.createElement('div');column.className='hyBody';
 for(const child of [...box.children])column.append(child);
 box.append(menu,column,card);
 const show=i=>{
  for(const [j,g] of groups.entries())if(g){g.hidden=i!==j&&!(i===2&&j===1);if(g.tagName==='DETAILS')g.open=!g.hidden}
  for(const [j,b] of [...menu.querySelectorAll(':scope > button')].entries())b.classList.toggle('now',j===i);
  column.scrollTop=0
 };
 for(const [i,title] of headings.entries()){
  const b=button(menu,(i+1)+'　'+title,()=>show(i));b.disabled=!groups[i]
 }

 const tip=document.createElement('p');tip.textContent=plan?'P · опорные точки\nC · контрольные точки':'Назначь проекторы и рассчитай точки, чтобы открыть карту.';menu.append(tip);
 const meta=document.createElement('div'),lock=document.createElement('span');
 meta.className='calibrationMeta080';
 lock.textContent='Calibration Lock '+(workspaceUI080.locked()?'включён':'выключен');
 meta.append(lock);
 button(meta,'Стыки · отчёт',workspaceUI080.showSeamsReport);
 menu.append(meta);
 if(plan){
  const pts=[...plan.points,...plan.checks],sel=document.createElement('select'),info=document.createElement('div');
  card.innerHTML='<h3>Карточка точки</h3>';card.append(sel,info);button(card,'Сохранить как Screen2',()=>$('#iceSave0528').click());
  for(const t of pts)sel.add(new Option(t.id,t.id));
  const map=$('#iceMapView0530');
  function select(){
   const t=pts.find(t=>t.id===sel.value);if(!t)return;
   const [x,y]=t.local,w=plan.cfg.w/2,m=n=>n.toFixed(3).replace('.',',')+' м';
   info.replaceChildren();
   for(const [label,val] of [['Вдоль от A',m(x+w)],['От оси к S'+(y<0?'−':'+'),m(Math.abs(y))],['Рулеткой от A',m(Math.hypot(w+x,y))],['Рулеткой от B',m(Math.hypot(w-x,y))],['Проекторы',t.projectors.join(', ')]]){
    const p=document.createElement('p'),b=document.createElement('b');p.textContent=label;b.textContent=val;p.append(b);info.append(p)
   }
   map.querySelectorAll('circle').forEach(c=>c.classList.toggle('now',c.querySelector('title')?.textContent.split(' ')[0]===t.id))
  }
  sel.onchange=select;
  map.onclick=e=>{const c=e.target.closest('circle');if(c){sel.value=c.querySelector('title').textContent.split(' ')[0];select()}};
  new MutationObserver(select).observe(map,{childList:true});select()
 }else card.textContent='Здесь появятся размеры выбранной точки и контрольные расстояния от A и B.';
 show(plan?1:0)
}
function overviews02(){
 const area=document.createElement('div');area.id='hyOverview';$('.center').append(area);
 let active='',picked=null;
 function close(){active='';picked=null;area.replaceChildren();body.classList.remove('hyOver')}
 function deck(kind){
  active=kind;body.classList.add('hyOver');area.replaceChildren();
  const left=document.createElement('aside'),work=document.createElement('div'),right=document.createElement('aside');
  area.append(left,work,right);
  if(kind==='feed'){
   const pack=packFeeds(),s=project.server,used=pack.outs.filter(o=>o.items.length).length;
   left.innerHTML='<h2>Источники</h2>';
   const byId=new Map(project.objects.map(o=>[o.id,o]));
   for(const [label,group] of [['Проекторы',project.objects.filter(o=>isFeedSource(o)&&o.type==='projector')],['LED-экраны',project.objects.filter(o=>isFeedSource(o)&&o.type!=='projector')]]){
    const heading=document.createElement('h3');heading.textContent=label+' · '+group.length;left.append(heading);
    for(const o of group){const row=button(left,o.name+' · '+resolution(o).join('×'),()=>{selected=o.id;deck(kind)});row.classList.toggle('now',o.id===selected)}
   }
   work.innerHTML='<h2>Видеовыходы　<span>'+used+' из '+pack.outs.length+'</span></h2><p>Виртуальный план · выбери два выхода для обмена содержимым.</p>';
   const servers=document.createElement('div');servers.className='hyServers';work.append(servers);
   for(let i=0;i<s.count;i++){
    const block=document.createElement('section');servers.append(block);
    block.innerHTML='<b>Сервер '+String(i+1).padStart(2,'0')+'</b>';
    for(const output of pack.outs.slice(i*s.outputs,(i+1)*s.outputs)){
     const n=output.i,cell=button(block,'',()=>{
      if(picked===null){picked=n;deck(kind);return}
      const first=picked;picked=null;
      if(first===n){deck(kind);return}
      const next=pack.tiles.map(t=>({...t,out:t.out===n?first:t.out===first?n:t.out}));
      const issue=next.filter(t=>t.out===n||t.out===first).map(t=>placementIssue(t,next)).find(Boolean);
      if(issue){say(issue,'warn');deck(kind);return}
      if(!pack.tiles.some(t=>t.out===first||t.out===n)){deck(kind);return}
      editLayout(list=>list.splice(0,list.length,...next),'Виртуальная раскладка изменена');deck(kind)
     });
     cell.className=picked===n?'now':output.items.length?'':'vacant';
     cell.innerHTML='<small>Выход '+(n%s.outputs+1)+'</small><b></b><small>'+(output.raster||[s.width,s.height]).join(' × ')+'</small>';
     cell.querySelector('b').textContent=output.items.map(t=>byId.get(t.id)?.name).join(', ')||'Свободен'
    }
   }
   right.innerHTML='<h2>План выходов</h2><p>Не размещено · '+pack.unplaced.length+'</p>';
   if(picked!==null)button(right,'Отменить выбор',()=>{picked=null;deck(kind)});
   button(right,'Раскладка и растр →',()=>{close();switchTab('feed')});
   button(right,'План CSV',()=>$('#feedCSV').click());
   const msg=document.createElement('p');msg.textContent=[...pack.unplaced.map(t=>t.name+' · '+t.reason),...pack.warnings].join('\n');right.append(msg);
   right.insertAdjacentHTML('beforeend','<p>Head 0 защищён. Изменения остаются в локальном проекте.</p>')
  }else{
   left.innerHTML='<h2>Материалы</h2>';
   const images=mediaAssets().filter(a=>a.kind!=='video');
   const targets=project.objects.filter(o=>mediaTarget(o)&&resolution(o).every(n=>n>0));
   const target=targets.find(o=>o.id===selected)||targets.find(o=>o.id===project.target)||targets[0];
   const image=images.find(a=>a.id===picked)||images.find(a=>a.id===target?.mediaId)||images[0];
   for(const a of images){const b=button(left,a.name,()=>{picked=a.id;deck(kind)});b.classList.toggle('now',a===image)}
   button(left,'+ Импорт PNG',()=>pickMedia());
   work.innerHTML='<h2>Предпросмотр PNG</h2>';
   if(image){
    const pic=document.createElement('img');pic.alt=image.name;pic.src=image.data;work.append(pic)
   }else work.insertAdjacentHTML('beforeend','<p>Добавь PNG в библиотеку, чтобы увидеть его здесь.</p>');
   const timelines=showData().timelines||[];
   for(const t of timelines){
    const b=button(work,t.name+' · '+t.clips.length+' фрагм.',()=>{activeTL=t.id;close();switchTab('show')});
    const line=document.createElement('div');line.className='hyTrack';b.append(line);
    for(const clip of t.clips){const part=document.createElement('i');part.style.left=100*clip.start/timelineLength(t)+'%';part.style.width=100*clip.duration/timelineLength(t)+'%';line.append(part)}
   }
   right.innerHTML='<h2>Поверхность</h2>';
   const select=document.createElement('select');right.append(select);
   for(const t of targets)select.add(new Option(t.name,t.id,false,t===target));
   select.onchange=()=>{selected=select.value;deck(kind)};
   if(image&&target){
    const hint=document.createElement('p');hint.textContent=image.w+' × '+image.h+' → '+resolution(target).join(' × ');right.append(hint);
    button(right,'Открыть раскладку →',()=>{selected=target.id;close();switchTab('mapping');const list=$('#mapAsset');if(list&&[...list.options].some(o=>o.value===image.id)){list.value=image.id;list.dispatchEvent(new Event('change'))}})
   }
   if(target&&hySurface(target)){
    button(right,'Вид на сцене →',()=>{selected=target.id;close();switchTab('stage')});
   }
   button(right,'Шкала времени →',()=>{close();switchTab('show')})
  }
 }
 const originalSwitch=switchTab;
 switchTab=function(t){close();return originalSwitch(t)};
 const render=renderAll;
 renderAll=function(){render.apply(this,arguments);if(active)deck(active)};
 for(const [i,t] of [[1,'mapping'],[2,'feed']]){
  const open=()=>{switchTab(t);deck(t)};
  tabs[i].onclick=open;modes[i===1?'content':'feed'].unshift(['Обзор',open])
 }

}
