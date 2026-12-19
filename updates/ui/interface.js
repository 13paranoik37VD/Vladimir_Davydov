// Display strings only. Keep the editor's command labels and project data intact.
function hybridLabels(){
 return {
 'Scene objects':'Объекты','Object inspector':'Свойства','Scene Objects':'Объекты','Object Inspector':'Свойства','Scene / Объекты':'Объекты','Scene Objects ·':'Объекты ·',Surfaces:'Поверхности','LED screens':'Экраны LED','3D models':'Модели 3D','Array…':'Массив…',Content:'Контент',Rays:'Лучи',Footprints:'Покрытие',Heatmap:'Нагрев','Projection only':'Только проекция',Move:'Сдвиг','Rotate PJ':'Поворот','Move: View':'По виду','Move: X':'По X','Move: Y':'По Y','Move: Z':'По Z',Feed:'Выходы','Pixel perfect':'Пиксель в пиксель','Auto Pack':'Распределить','Screens / Sources':'Экраны и источники','Physical outputs':'Физические выходы','Content Mapping':'Раскладка','Media → Screen → Feed':'Медиа → Экран → Выход','Stage ↗':'Сцена ↗','Feed ↗':'Выходы ↗','Zoom':'Масштаб','Regions':'Области','Region Inspector':'Свойства области','Layers / Composition':'Слои и композиция','Map to screens…':'Назначить на экраны…','Timeline / Transport':'Шкала времени','Local preview · NDF':'Локальный просмотр · NDF','Edit clip':'Изменить клип','Close':'Закрыть','Save current to library':'Сохранить в библиотеку','Export current .d3pb':'Сохранить копию…','План JSON':'План JSON',
 File:'Файл',Home:'Проекты','New project':'Новый проект','Open project…':'Открыть проект…','Save project':'Сохранить проект','Demo scene':'Демосцена',Updates:'Обновления',Edit:'Правка',Undo:'Отменить',Redo:'Повторить',Duplicate:'Копия',Delete:'Удалить',View:'Вид',Stage:'Сцена',Mapping:'Раскладка',Feeds:'Выходы',Layers:'Слои',Timeline:'Шкала времени',Calibration:'Базовая калибровка',Validate:'Проверка',Projection:'Проекция','Scene panel':'Объекты','Inspector panel':'Свойства','Clean preview':'Чистый просмотр',Create:'Создать',Surface:'Поверхность',Projectors:'Проекторы','PNG screen':'Экран из PNG','3D model (OBJ)':'Модель OBJ','LED shapes':'Формы LED',Tools:'Инструменты','PNG Library':'Библиотека PNG','Snap settings':'Привязки','D3 Connect':'Подключение D3',Help:'Справка','Controls / help':'Управление','Projection tools':'Проекторы',Batch:'Групповая настройка',Optimize:'Оптимизация','Auto Fill':'Автозаполнение','Auto Blend':'Автосмешивание','+ PNG screen':'+ Экран PNG','+ 3D model':'+ Модель 3D',Camera:'Камера',Top:'Сверху',Front:'Спереди',Side:'Сбоку','4 Views':'Четыре вида',Fit:'Вписать','+ Cam':'+ Камера','− Cam':'− Камера',Perspective:'Перспектива','Saved camera views…':'Сохранённые виды…','Build / Sync':'Синхронизация','GitHub Updates':'Обновления GitHub','Projects folder':'Папка проектов','Reports folder':'Папка отчётов',
 'Project workspace':'Мои проекты','+ New project':'+ Новый проект','Open .d3pb…':'Открыть .d3pb…','Ice arena demo':'Демо ледовой арены','Save project to Projects':'Сохранить в библиотеку','Save separate copy…':'Сохранить копию…','Open Projects folder':'Папка проектов','Open Reports folder':'Папка отчётов','Saved projects':'Сохранённые проекты',Save:'Сохранить',Projects:'Проекты',More:'Ещё','+ Surface ▾':'+ Поверхность ▾','Projection ↗':'Проекция ↗','+ Projectors':'+ Проекторы',Photometry:'Фотометрия',
 'Connection / Smart Connect':'Подключение к Designer','API port':'Порт API','Smart Connect':'Поиск в сети','Find servers':'Найти серверы','Auto project folder':'Найти папку проекта','Check connection':'Проверить подключение','Session info':'Сведения о сеансе','Sync mode':'Что перенести','Build / Sync · All':'Весь проект','Stage only':'Только сцена','Mapping only':'Только раскладка','Media only':'Только медиа','Timeline + Media / Mapping':'Шкала времени, медиа и раскладка','Feeds only':'Только выходы','Feed layout':'Раскладка выходов','Advanced / Settings':'Дополнительные настройки','Save report':'Сохранить отчёт','Open Reports':'Открыть отчёты','Operation report':'Журнал операций','Stage only / Legacy tools':'Сцена и прежние инструменты','Machine names / UID · server order':'Имена или UID машин по порядку серверов','Output raster overrides (server.output=W×H)':'Размер выходов (сервер.выход=Ш×В)','Server.Out → head (с нуля)':'Сервер.Выход → Head (0 зарезервирован)','Sync explicit projector targets (confirm)':'Передавать назначенные цели проекторов с подтверждением','Sync screen / OBJ position & rotation':'Положение и поворот экранов и OBJ','Update existing Feed positions':'Обновлять позиции существующих Feeds','Repair reflected OBJ meshes':'Исправлять зеркальные модели OBJ','Sync projector position / aim':'Положение и направление проекторов','Also sync projector optics / roll (full calibration)':'Также оптика и крен (полная калибровка)','Auto Blend group → Dynamic Blend (opt-in)':'Передать группу Auto Blend в Dynamic Blend','Gamma (optional)':'Гамма (необязательно)','Curve power (optional)':'Степень кривой (необязательно)','Multiple timelines → named Tracks':'Именованные дорожки для нескольких шкал','Create missing Tracks':'Создать недостающие дорожки','Physical Feed source units':'Единицы источника Feeds','Pixels':'Пиксели','Normalized':'Нормированные','ScreenRect units':'Единицы ScreenRect','Pixels (recommended)':'Пиксели (рекомендуется)','Normalized UV (diagnostic)':'Нормированные UV (диагностика)','Content Mapping / PNG masks':'Раскладка и маски PNG','Transfer selected Mapping + mask':'Передать выбранную раскладку и маску','Transfer all assigned Mappings':'Передать все назначенные раскладки','Update matching existing clips':'Обновлять совпадающие клипы','Sync clip start / duration (one confirmation per Timeline)':'Начало и длина клипов (подтверждение для каждой шкалы)','Build Mapping + Media + Timeline':'Передать раскладку, медиа и шкалу времени',
 '1 · Arena / projectors':'1 · Арена и проекторы','+ Ice surface':'+ Ледовая площадка','Assign visible PJ':'Назначить видимые проекторы','Allocate PJ feeds':'Распределить выходы','Corner radius (m)':'Радиус углов (м)','Raster safety margin (%)':'Запас растра (%)','Target lineup points / projector':'Опорных точек на проектор','Candidate step (m)':'Шаг поиска (м)','Calculate points + mesh':'Рассчитать точки и сетку','Commit as Screen2 OBJ':'Сохранить в сцене как Screen2 OBJ','2 · Marker map':'2 · Карта маркеров','Map rotation':'Поворот карты','Projector filter':'Фильтр проекторов','All PJ':'Все проекторы','Reset view':'Сбросить вид','Монтажная карта / Print':'Монтажная карта для печати','Debug print':'Техническая карта','Plan JSON':'План JSON','Test PNGs':'Тестовые PNG','3 · Measured points / tape calculator':'3 · Измерения рулетками','Distance A (m)':'От A (м)','Distance B (m)':'От B (м)','Compute XY':'Вычислить XY','Add measured + recalc':'Добавить и пересчитать','Exclude + recalc':'Исключить и пересчитать','Read calibration':'Прочитать калибровку','Transfer P (preview)':'Предпросмотр передачи P','Export tablet controller':'Экспорт пульта планшета','Unlock planning':'Снять блокировку','Lock calibration':'Заблокировать калибровку','5 · Seam verification / Dynamic Blend':'5 · Контроль швов и Dynamic Blend','Control marker':'Контрольная точка',Projector:'Проектор','Save measurement':'Сохранить измерение','Export seam report':'Отчёт по швам','Blend preview only':'Предпросмотр смешивания','Preview & apply Dynamic Blend':'Просмотр и применение Dynamic Blend','+ Projectors · Auto Layout':'+ Авторасстановка проекторов'
 }
}
function hybridMenus(groups){
 const labels=hybridLabels(),translate=x=>Object.hasOwn(labels,x)?labels[x]:x;
 return groups.map(g=>({title:translate(g.title),items:g.items.map(i=>({...i,title:translate(i.title)}))}))
}

;(function(){
 const labels=hybridLabels(),body=document.body,bar=$('.toolbar'),tools=$('.global-tools'),nav=$('.workspace-tabs'),ice=$('#iceStudio0528');
 const projection=[...nav.children].find(b=>!b.dataset.tab&&b.textContent.trim()==='Projection');
 const sync=[...tools.children].find(b=>b.textContent.trim()==='Build / Sync');
 function caption(el){
  for(const node of el.childNodes){
   if(node.nodeType!==3)continue;
   const key=node.data.trim();
   if(Object.hasOwn(labels,key)&&labels[key]!==key)node.data=node.data.replace(key,labels[key])
  }
 }
 const top=document.createElement('nav'),sub=document.createElement('div');
 top.id='hyTop';sub.id='hySub';bar.prepend(top);bar.after(sub);
 function button(parent,title,fn){
  const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;parent.append(b);return b
 }
 const go=t=>()=>switchTab(t);
 const tabs=[button(top,'Сцена',go('stage')),button(top,'Контент',go('mapping')),button(top,'Выходы',go('feed')),button(top,'Калибровка',workspaceUI080.chooseCalibration)];
 body.classList.add('hybrid');
 const modes={
  stage:[['Объекты',go('stage')],['Проекция',()=>projection.click()],['Показать всю сцену',()=>$('#fit').click()],['Проверить сцену',go('check')]],
  content:[['Раскладка',go('mapping')],['Шкала времени',go('show')],['Слои',go('layers')],['Библиотека PNG',()=>$('#mediaLibrary').click()]],
  feed:[['Раскладка выходов',go('feed')],['Архив Feeds',workspaceUI080.showFeedArchive],['Растры выходов',workspaceUI080.showOutputRasters],['Перенести Feeds',()=>{sync.click();const panel=$('#panel0534');if(panel&&$('#modal').open){
  $('#mode057').value='feeds';$('#feedMode058').value='auto';$('#feedMode058').dispatchEvent(new Event('change',{bubbles:true}));panel.open=true;panel.scrollIntoView({block:'start'})
 }}],['План Feeds',()=>{sync.click();const panel=$('#panel0534');if(panel&&$('#modal').open){$('#mode057').value='feeds';panel.open=true;panel.scrollIntoView({block:'start'})}}]],
  other:[['Универсальная калибровка',workspaceUI080.openUniversalCal],['Калибровка ледовой площадки',()=>ice.click()],['Параметры проекторов',go('calibration')]]
 };
 let previous;
 function refresh(){
  const group=['mapping','layers','show'].includes(tab)?'content':tab==='feed'?'feed':tab==='calibration'?'other':'stage';
  const i=['stage','content','feed','other'].indexOf(group);
  tabs.forEach((b,j)=>b.classList.toggle('chosen',i===j));
  if(previous!==group){
   previous=group;sub.replaceChildren();
   for(const [title,fn] of modes[group])button(sub,title,fn);
   const hint=document.createElement('span');hint.textContent=['3D · сцена','PNG · маски','Виртуальный план по умолчанию','QuickCal'][i];sub.append(hint)
  }
  const active=body.classList.contains('hyOver')?0:tab==='stage'?Number(body.classList.contains('proj024')):({mapping:1,show:2,layers:3,feed:1,check:3,calibration:0})[tab];
  [...sub.children].forEach((b,j)=>b.classList.toggle('chosen',j===active))
 }
 new MutationObserver(refresh).observe(nav,{attributes:true,attributeFilter:['class'],subtree:true});
 new MutationObserver(refresh).observe(body,{attributes:true,attributeFilter:['class']});
 const dialog=$('#modal'),box=$('#modalBody');
 /* workspaces */
  function adapt(){
  const isSync=!!$('#mode057'),isIce=!!$('#iceSurface0528');
  dialog.classList.toggle('hyIce',isIce);dialog.classList.toggle('hySync',isSync);
  const close=dialog.querySelector(':scope > .d3pbCloseBar050 > button');
  close?.setAttribute('aria-label',isIce?'Закрыть калибровку':'Закрыть окно');
  if(!isSync&&!isIce)return;
  caption($('#modalOK'));
  $('#modalTitle').textContent=isIce?'Калибровка льда':'Синхронизация с Designer';
  box.querySelectorAll('button,summary,h3,label,option[value]').forEach(el=>{
   if(el.tagName==='OPTION'&&!['mode057','units310','feedMode058'].includes(el.parentElement.id))return;
   caption(el)
  });
  if(isIce)ice02();
  if(isSync){
   box.querySelector('p').textContent='Проверь сервер и проект перед переносом. Для локального расчёта открой раздел выходов.';
   const mode=$('#mode057'),feed=$('#feedMode058'),apply=$('#all312');
   const note=apply.parentElement.querySelector('p');
   function explain(){
    const local=mode.value==='feeds'&&feed.value==='plan';
    apply.textContent=local?'Рассчитать виртуальный план':'Начать синхронизацию…';
    note.textContent=local?'Локально, без записи в Designer.':mode.value==='feeds'&&feed.value==='auto'?'Предлагает подтверждённый физический выход. При его отсутствии планирует виртуальные Feeds.':mode.value==='feeds'&&feed.value==='detached'?'Отдельные Feed Scene. Активные Machine и выходы не изменяются.':mode.value==='feeds'?'Физические выходы · только Solo. Проверь привязки.':'Возможна запись в Designer. Физические выходы исключены.';
   }
   mode.addEventListener('change',explain);feed.addEventListener('change',explain);box.addEventListener('click',explain,{signal:dialogSignal.signal});explain();sync02(mode,feed,apply);
   const actions=document.createElement('div');actions.className='row';
   button(actions,'Smart Sync',workspaceUI080.openSmartSync);
   box.querySelector('.hyFlow').after(actions)
  }
 }
 let dialogSignal=new AbortController();
 new MutationObserver(()=>{if(box.querySelector(":scope > .hySteps,:scope > .hyFlow"))return;dialogSignal.abort();dialogSignal=new AbortController();adapt()}).observe(box,{childList:true});
 document.querySelectorAll('.home300 h2,.home300 b,.homeActions300 button,.global-tools>button,.compactMore050>summary,#save,.stage-actions button,.viewbar button:not(.d3pbHidden050)').forEach(caption);
 const chromeLabels='.tree-group024>summary,.heading,.tree-actions button,.feedtop h2,.feedtop button,.feedtop .tag,.viewbar label,#moveAxis option[value],#gizmoMode option[value],#inspector .row button';
 function localize(root){root.querySelectorAll(chromeLabels).forEach(caption)}
 localize(document);
 for(const id of ['tree','inspector','mapping','feed','layers','show']){
  const root=document.getElementById(id);
  if(root)new MutationObserver(()=>localize(root)).observe(root,{childList:true})
 }
 const home=$('.home300');home.querySelector('.note').textContent='D3 PROJECT BUILDER · '+VERSION;
 home.querySelector('.muted').textContent='Открой сохранённый проект или создай новую сцену';

 sync.textContent='Синхронизация';sync.id=sync.id||'hySyncButton';
 const connection=document.createElement('button');connection.type='button';connection.id='designerConnection080';connection.setAttribute('aria-live','polite');sync.after(connection);
 const desktopEndpoint=location.protocol==='http:'&&location.hostname==='127.0.0.1';
 async function readConnection(ep,signal){
  const infoResponse=await fetch('/bridge/info',{cache:'no-store',signal});
  if(!infoResponse.ok)throw Error('Bridge unavailable');
  const {token}=await infoResponse.json();
  const response=await fetch('/bridge/show/0310',{method:'POST',signal,headers:{'X-D3PB-Token':token,'Content-Type':'application/json'},body:JSON.stringify({host:ep.host,port:ep.port,op:'probe'})});
  if(!response.ok)throw Error('Designer probe failed');
  const payload=await response.json();
  return payload.value??payload;
 }
 const endpoint=()=>{try{const e=JSON.parse(localStorage.getItem('d3pb-endpoint')||'{}');return typeof e.host==='string'&&e.host.trim()&&Number.isInteger(e.port)&&e.port>0&&e.port<=65535?e:null}catch{return null}};
 const key=e=>e?e.host+':'+e.port:'';
 let checking=false,last=null,retryAfter=0;
 function paintConnection(){
  const ep=endpoint(),same=last&&last.key===key(ep),fresh=same&&Date.now()-last.at<30000;
  const state=!ep?'unset':!desktopEndpoint?'offline':checking?'checking':fresh&&last.ok?'online':fresh?'offline':'unknown';
  const labels={unset:'d3: не настроен',offline:'d3: нет связи',checking:'d3: проверка…',online:'d3: подключён',unknown:'d3: не проверен'};
  if(connection.textContent!==labels[state])connection.textContent=labels[state];connection.style.color=state==='online'?'#65d68a':state==='offline'?'#ff8080':state==='checking'?'#e4b85c':'var(--muted)';
  connection.title=(ep?key(ep):'Адрес не задан')+(same?' · '+new Date(last.at).toLocaleTimeString():'')+' · '+labels[state];
 }
 async function checkConnection(){
  if(checking||Date.now()<retryAfter||$('#modal').open)return;
  const ep=endpoint();if(!ep||!desktopEndpoint){last=null;paintConnection();return}
  checking=true;paintConnection();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{const r=await readConnection(ep,controller.signal);if(key(endpoint())===key(ep))last={key:key(ep),at:Date.now(),ok:r.status==='OK'&&Array.isArray(r.identity)&&r.identity.length===3&&r.identity.every(v=>typeof v==='string'&&v.trim())&&Array.isArray(r.stage)}}
  catch{if(key(endpoint())===key(ep))last={key:key(ep),at:Date.now(),ok:false}}
  finally{clearTimeout(timer);if(controller.signal.aborted)retryAfter=Date.now()+30000;checking=false;paintConnection()}
 }
 connection.onclick=()=>{const ep=endpoint();if(!ep){sync.click();return}alert(connection.title);checkConnection()};
 setInterval(()=>{if(!document.hidden)checkConnection()},10000);setInterval(paintConnection,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkConnection()});paintConnection();checkConnection();
 const polish=document.createElement('style');polish.textContent=`
 body.hybrid #modal.hyIce > .d3pbCloseBar050{justify-content:flex-start}
 body.hybrid #modal.hyIce > #modalTitle{display:flex;align-items:center;min-height:32px;padding:0 0 0 44px}
 body.hybrid #modal.hyIce .d3pbClose050{width:32px;height:32px;display:grid;place-items:center;padding:0;
  color:#b9c9d6;background:#232c35;border:1px solid #43505e;border-radius:8px;font-size:23px;line-height:1}
 body.hybrid #modal.hyIce .d3pbClose050:hover{color:#fff;background:#354352;border-color:#7894a7}
 body.hybrid #modal.hyIce .d3pbClose050:focus-visible{outline:2px solid #76dbed;outline-offset:2px}
 #saveState080{display:inline-grid;place-items:center;width:16px;flex-shrink:0;color:#e4b85c}
 #saveState080::before{content:'';width:7px;height:7px;border-radius:50%;background:currentColor}
 #saveState080[data-dirty='false']{color:#697a88}
 .hySteps .calibrationMeta080{display:grid;gap:6px;padding-top:8px;margin-top:8px;border-top:1px solid var(--line);font-size:11px;color:var(--muted)}
 .calibrationMeta080 button{width:100%;text-align:left}
 `;document.head.append(polish);
 body.classList.add('hybrid');layout02();overviews02();refresh();requestAnimationFrame(resize)
})();
