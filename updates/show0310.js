
// D3PB_SHOW_0310
const workspaceUI080={};
(function showIntegration0310(){
'use strict';
let busy=false;
const appVersion=VERSION;

 // 062 step 1: a mapped surface is not a physical video source.
 // Override the historical base editor predicate in installed applications too.
 function isFeedSource062(o){return !!o&&(['led','ring','curve','projector'].includes(o.type)||o.type==='model'&&o.mapped===true&&o.hasUV===true&&o.exportRole0517==='led'||o.type==='mask'&&o.feedRole062==='led')}
 isFeedSource=isFeedSource062;
 feedResult=null;



 // Local folders use the authenticated Mac Bridge, never Designer on Windows.
 const workspace=async(op,fields={})=>{
  const info=await fetch('/bridge/info',{cache:'no-store'}).then(r=>r.json());
  const r=await fetch('/bridge/show/0310',{method:'POST',headers:{'X-D3PB-Token':info.token,'Content-Type':'application/json'},body:JSON.stringify({op,...fields})});
  const v=await r.json();if(!r.ok||v.error)throw Error(v.error||r.status);
  if(!v.show0310||!['OK','SAVED','EXISTING'].includes(v.status))throw Error('Local workspace unavailable: '+JSON.stringify(v));
  return v
 };
 const originalDownload=download;
 let folderWarning='',diskQueue=Promise.resolve(),homeGeneration=0;
 const localDesktop=location.protocol==='http:'&&location.hostname==='127.0.0.1';
 function warnWorkspace(e){folderWarning=e.message||String(e);say('Папка D3: '+folderWarning+' · локальная библиотека сохранена, если доступна','warn')}
 function saveDisk(p,ifAbsent=false,backup=false,verify=false){
  if(!localDesktop)return Promise.reject(Error('Запусти приложение .app'));
  const task=diskQueue.catch(()=>{}).then(()=>workspace('projectSave',{project:p,ifAbsent,backup,verify}));
  diskQueue=task;return task.then(v=>{folderWarning='';return v})
 }

 // 0512: the named project on disk, not a stale dirty flag, is the exit checkpoint.
 let exitSaving0512=false;
 function exitBlock0512(allowBusy=false){
  if((busy&&!allowBusy)||homeBusy300)return 'Заверши текущую операцию.';
  if(!readySave0216)return 'Восстановление проекта ещё не закончено.';
  if(pointer||rotatePick)return 'Заверши перемещение или поворот объекта (Esc).';
  if(typeof feedDrag!=='undefined'&&feedDrag||typeof mapDrag!=='undefined'&&mapDrag)return 'Заверши редактирование Mapping / Feeds.';
  if(!allowBusy&&$$('dialog').some(d=>d.open))return 'Закрой активное окно.';
  return '';
 }
 async function verifiedSave0512(allowBusy=false){
  if(exitSaving0512)throw Error('Сохранение уже выполняется.');
  exitSaving0512=true;
  try{
   const block=exitBlock0512(allowBusy);if(block)throw Error(block);
   document.activeElement?.blur();
   clearTimeout(saveTimer0216);
   // Finish any older queued autosave before taking the authoritative snapshot.
   if(savePromise0216)await savePromise0216;
   await diskQueue.catch(()=>{});
   const block2=exitBlock0512(allowBusy);if(block2)throw Error(block2);
   if(!hasProject300(project)&&!dirty)return true; // do not overwrite recovery with an empty start screen
   if(!projectID300(project))throw Error('Нет ID проекта. Сохрани отдельную копию.');
   if(recoveryFailed0216&&!hasProject300(project))throw Error('Сначала восстанови проект.');
   const owner=project,rv=revision,p=snapshotDisk();
   const r=await saveDisk(p,false,false,true);
   if(r.status!=='SAVED'||r.verified!==true||!r.path)throw Error('Не подтверждена запись файла проекта.');
   if(project!==owner||revision!==rv)throw Error('Проект изменился во время сохранения. Повтори команду.');
   // Refresh the startup recovery file as well. A failed secondary cache is not
   // permission to discard a verified named project.
   try{
    const info=await fetch('/bridge/info',{cache:'no-store'}).then(x=>x.json());
    const q=await fetch('/bridge/recovery',{method:'POST',headers:{'X-D3PB-Token':info.token,'Content-Type':'application/json'},body:JSON.stringify({project:p})});
    if(!q.ok||!(await q.json()).ok)throw Error('Recovery write failed');
   }catch(e){console.warn('Named project verified; secondary recovery unavailable',e)}
   if(project!==owner||revision!==rv||exitBlock0512(allowBusy))throw Error('Проект или операция изменились во время сохранения.');
   project.savedAt0216=p.savedAt0216;dirty=false;
   say('Проект сохранён и проверен: '+r.path,'good');
   return true
  }finally{exitSaving0512=false}
 }

 function snapshotDisk(p=project){const q=snapshot0214(p);q.version=appVersion;q.savedAt0216=Date.now();return q}
 async function saveReportDisk(kind,report,p=project){
  const pid=projectID300(p);if(!pid)throw Error('Project ID missing');
  return workspace('reportSave',{projectId:pid,projectName:p.name,kind,report})
 }
 function showFolder(folder){return workspace('workspaceOpen',{folder,projectId:projectID300(project)}).catch(e=>{warnWorkspace(e);alert('Не удалось открыть папку: '+e.message)})}
 // Route the existing Stage / Mesh, Sync and Show report downloads to Reports.
 // Keep unrelated exports (OBJ, CSV, technical packages) unchanged.
 download=function(name,data,mime){
  if(localDesktop&&typeof name==='string'&&/report.*\.json$/i.test(name)&&typeof data==='string'){
   let report;try{report=JSON.parse(data)}catch{return originalDownload(name,data,mime)}
   if(!report||(Array.isArray(report)&&!report.length)||(Array.isArray(report.entries)&&!report.entries.length)){say('Нет записей для отчёта. Открой Reports для предыдущих операций.','warn');return}
   const p={projectId300:projectID300(project),name:project.name};
   return saveReportDisk(name,report,p).then(v=>say('Отчёт сохранён: '+v.path,'good')).catch(e=>{warnWorkspace(e);originalDownload(name,data,mime)})
  }
  if(localDesktop&&typeof name==='string'&&/\.(obj|png|csv|json)$/i.test(name)){
   const p={projectId:projectID300(project),projectName:project.name};
   if(/_test\.png$/i.test(name)){const o=project.objects.find(x=>x.name+'_test.png'===name);if(o)name=o.name+'_Test_'+resolution(o).join('x')+'.png'}
   return (async()=>{try{const blob=data instanceof Blob?data:typeof data==='string'&&data.startsWith('data:')?await fetch(data).then(r=>r.blob()):new Blob([data],{type:mime});if(!blob.size||blob.size>64*1024*1024)throw Error('Export size');const encoded=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(String(reader.result).split(',')[1]);reader.onerror=no;reader.readAsDataURL(blob)});const r=await workspace('artifactSave',{...p,filename:name,data:encoded});say('Файл сохранён: '+r.path,'good')}catch(e){warnWorkspace(e);originalDownload(name,data,mime)}})()
  }
  return originalDownload(name,data,mime)
 };
 // Archive and remove the IndexedDB entry in one transaction.
 async function deleteLibrary080(id){
  if(!db)return;
  await new Promise((ok,no)=>{
   const tx=db.transaction('projects','readwrite'),st=tx.objectStore('projects');
   tx.oncomplete=ok;tx.onabort=()=>no(tx.error||Error('Удаление отменено'));
   const index=st.get('v300:index'),entry=st.get('v300:project:'+id);
   entry.onsuccess=()=>{if(entry.result!==undefined){st.put(entry.result,'v300:deleted:'+id);st.delete('v300:project:'+id)}};
   index.onsuccess=()=>st.put((index.result||[]).filter(row=>row.id!==id),'v300:index');
  });
  archiveCache300.delete(id)
 }
 function appendDelete080(list,item,row,onDisk){
  const wrap=document.createElement('div'),del=document.createElement('button');
  del.type='button';del.textContent='Удалить';del.className='danger';wrap.append(item,del);list.append(wrap);
  del.disabled=row.id===projectID300(project);
  if(del.disabled)del.title='Сначала открой другой проект';
  del.onclick=async()=>{
   if(homeBusy300||row.id===projectID300(project)||!confirm('Удалить проект «'+row.name+'»? Резервная копия сохраняется.'))return;
   let removed=false;
   await homeAction300(async()=>{
    if(onDisk){
     await diskQueue.catch(()=>{});
     await workspace('projectDelete',{id:row.id});
     removed=true;
    }
    if(!onDisk){
     const archive=await readArchive300(row.id);
     originalDownload(archive.name+'.d3pb',JSON.stringify(archive,null,2),'application/json');
    }
    await deleteLibrary080(row.id);
    removed=true;
   });
   if(removed)await openHome300();
  };
 }
 const openBrowserHome080=openHome300;
 openHome300=async function(startup=false){
  await openBrowserHome080(startup);
  if(!db||!home300?.open||homeBusy300)return;
  const rows=(await dbGet300('v300:index')||[]).slice().sort((a,b)=>b.time-a.time);
  const list=home300.querySelector('.projectsList300'),cards=[...list.children];
  if(cards.length!==rows.length||cards.some(x=>!x.matches('.projectCard300')))return;
  cards.forEach((card,i)=>appendDelete080(list,card,rows[i],false));
 };
 // New projects default to external splitter; preserve explicitly saved settings.
 const blankBeforeSplitter080=blank;
 blank=function(){const p=blankBeforeSplitter080.apply(this,arguments);p.server.split=true;return p};
 if(localDesktop){
  const oldArchive=archive300;
  archive300=async function(p){const entry=await oldArchive(p);if(hasProject300(p)){try{await saveDisk(p)}catch(e){warnWorkspace(e)}}return entry};
  const oldAuto=autoSave;
  autoSave=async function(){
   // When IndexedDB is unavailable, the original recovery mechanism still works.
   // Also maintain the named file on disk without writing on every idle tick.
   const copy=!db&&readySave0216&&dirty&&!pointer?.object&&!rotatePick&&hasProject300(project)?snapshotDisk():null;
   const rev=revision;await oldAuto();
   if(copy&&rev===revision){try{await saveDisk(copy)}catch(e){warnWorkspace(e)}}
  };
  const oldSaveCurrent=saveCurrent300;
  saveCurrent300=async function(){
   if(db)return oldSaveCurrent();
   if(savePromise0216)await savePromise0216;
   if(hasProject300(project)&&readySave0216)await saveDisk(snapshotDisk())
  };
  saveProject=async function(){
   const p=snapshotDisk();try{
    if(savePromise0216)await savePromise0216;
    const r=await saveDisk(p,false,true);
    say('Проект сохранён: '+r.path,'good');
    await autoSave()
   }catch(e){warnWorkspace(e);originalDownload(p.name+'.d3pb',JSON.stringify(p,null,2),'application/json');await autoSave()}
  };
  $('#save').onclick=()=>saveProject();
  const oldOpenHome=openHome300;
  openHome300=async function(startup=false){
   const generation=++homeGeneration;
   await oldOpenHome(startup);
   if(!home300?.open||homeBusy300||generation!==homeGeneration)return;
   const list=home300.querySelector('.projectsList300'),status=home300.querySelector('.homeStatus300');
   const originalCards=Array.from(list.children);
   for(const card of originalCards)for(const button of card.querySelectorAll('.danger'))button.disabled=true;
   status.textContent='Чтение папки Projects…';
   try{
    let res=await workspace('projectList'),rows=res.projects||[],ids=new Set(rows.map(x=>x.id));
    if(readySave0216&&hasProject300(project)&&projectID300(project)&&!ids.has(projectID300(project))){
     try{await saveDisk(snapshotDisk(),true);ids.add(projectID300(project))}catch(e){warnWorkspace(e)}
    }
    let library=[];if(db){try{library=await dbGet300('v300:index')||[]}catch{}}
    if(!Array.isArray(library))library=[];
    library.sort((a,b)=>b.time-a.time);
    // Migrate only missing files, never replace a file with an older library copy.
    const deleted=new Set(res.deletedIds||[]);
    library=library.filter(x=>!deleted.has(x.id));
    const missing=library.filter(x=>!ids.has(x.id));
    let failed=[];
    for(const row of missing){
     if(!home300.open||generation!==homeGeneration)return;
     status.textContent='Копирование в Projects: '+row.name;
     try{const p=await readArchive300(row.id);await saveDisk(p,true)}catch(e){failed.push(row.id);warnWorkspace(e)}
    }
    res=await workspace('projectList');rows=res.projects||[];ids=new Set(rows.map(x=>x.id));
    if(!home300.open||generation!==homeGeneration)return;
    list.replaceChildren();
    for(const row of rows){
     const item=document.createElement('button');item.type='button';item.className='projectCard300';
     const title=document.createElement('b'),sub=document.createElement('span'),date=document.createElement('small');
     title.textContent=row.name;sub.textContent='Projects · '+(row.bytes/1048576).toFixed(1)+' MB';date.textContent=new Date(row.time).toLocaleString();
     item.append(title,sub,date);
     item.onclick=()=>homeAction300(async()=>{
      if(row.id===projectID300(project)){home300.close();return}
      const saved=await workspace('projectRead',{id:row.id});const p=loadProject(JSON.stringify(saved.project));await activate300(p)
     });
     appendDelete080(list,item,row,true)
    }
    // Preserve access to every library entry whose migration failed.
    for(const row of library.filter(x=>!ids.has(x.id))){
     const item=document.createElement('button');item.type='button';item.className='projectCard300';item.textContent=row.name+' · локальная библиотека';
     item.onclick=()=>homeAction300(async()=>{if(row.id===projectID300(project)){home300.close();return}await activate300(await readArchive300(row.id))});appendDelete080(list,item,row,false)
    }
    status.textContent='Projects: '+rows.length+(failed.length?' · не скопировано: '+failed.length:'')+' · Документы / D3 Project Builder 1.0.1';
   }catch(e){
    if(home300?.open&&generation===homeGeneration){list.replaceChildren(...originalCards);status.textContent='Папка Projects недоступна: '+e.message+' · используется прежняя библиотека'}
   }
  };
  const actions=home300?.querySelector('.homeActions300');
  if(actions){
   for(const [name,folder] of [['Open Projects folder','projects'],['Open Reports folder','reports']]){
    const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>showFolder(folder);actions.append(b)
   }
   const save=home300.querySelector('#saveHome300');
   if(save){save.textContent='Save project to Projects';save.onclick=()=>homeAction300(async()=>{const r=await saveDisk(snapshotDisk(),false,true);if(db)await oldArchive(snapshotDisk());home300.querySelector('.homeStatus300').textContent='Сохранено: '+r.path})}
   const exported=home300.querySelector('#exportHome300');if(exported){exported.textContent='Save separate copy…';exported.onclick=()=>originalDownload(project.name+'.d3pb',JSON.stringify(snapshotDisk(),null,2),'application/json')}
  }
  const projectsButton=$$('.global-tools button').find(b=>b.textContent.trim()==='Projects');
  if(projectsButton)projectsButton.onclick=()=>openHome300();
  const filesButton=document.createElement('button');filesButton.type='button';filesButton.textContent='Files';filesButton.title='Projects / Reports';filesButton.onclick=()=>showFolder('root');$('.global-tools')?.append(filesButton);
 }

const mainBuild=$$('.global-tools button').find(b=>b.textContent.trim()==='Build in Disguise');const advancedBuild=mainBuild?.onclick;

 function feedMachineProposal0532(inv,count){
  if(!Number.isInteger(count)||count<1||!Array.isArray(inv.machines))throw Error('Invalid machine inventory');
  const ms=inv.machines.filter(m=>!m.error&&m.uid&&m.name&&m.feed?.uid&&m.feed?.path);
  if(ms.length!==count)throw Error('Найдено '+ms.length+' Machine с Feed Scene, ожидается '+count+'. Укажи соответствие вручную.');
  if(new Set(ms.map(m=>m.uid)).size!==count||new Set(ms.map(m=>m.feed.uid)).size!==count||new Set(ms.map(m=>String(m.name).toLowerCase())).size!==count)throw Error('Неоднозначные Machine / Feed Scenes; назначь вручную');
  return ms.slice().sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true,sensitivity:'base'}));
 }

 function feedRoutes0534(inv,plan,names,map,create){
  if(!Array.isArray(inv.identity)||inv.identity.length!==3||!inv.identity.every(Boolean))throw Error('Не определена сцена Designer');
  const ids=names.split(';').map(x=>x.trim()),used=new Set();
  if(ids.length!==plan.serverCount||ids.some(x=>!x))throw Error('Укажи Machine для каждого сервера');
  const matrix=heads0534(map,ids.length,plan.outputsPerServer);
  return ids.map((id,i)=>{
   const matches=inv.machines.filter(m=>m.uid===id||String(m.name).toLowerCase()===id.toLowerCase());
   const m=matches[0],f=m?.feed;
   if(matches.length!==1||m.error||!m.uid||!f?.uid||!f.path||used.has(f.uid)||inv.machines.filter(x=>x.uid===m.uid||x.feed?.uid===f.uid).length!==1)throw Error('Проверь Machine и Feed Scene: '+id);
   used.add(f.uid);
   const routes=matrix[i];
   const tiles=plan.tiles.filter(t=>t.server===i+1).map(t=>{
    const head=routes[t.output-1],found=f.heads.filter(c=>c.head===head);
    if(head<1||head>31||/gui|desktop|operator|control monitor|internal display|built-in|laptop|управлен|встроенн/i.test(found[0]?.name||''))throw Error('GUI или неподдерживаемый head '+head);
    if(!found.length)throw Error(m.name+' · отсутствует head '+head);
    if(found.length>1||found.length&&found[0].resolution.join('x')!==t.headSize.join('x'))throw Error(m.name+' · проверь растр head '+head+' для '+t.name);
    return {...t,head};
   });
   return {label:m.name,role:m.role,feed:f,machineUid:m.uid,tiles,routes};
  });
 }
 function heads0534(map,count,outputs){
  const heads=new Map();
  for(const entry of map.split(/[;\n]/).filter(x=>x.trim())){
   const match=entry.trim().match(/^(\d+)\.(\d+)\s*=\s*(\d+)$/);
   if(!match)throw Error('Head: формат 1.2=1');
   const [s,o,h]=match.slice(1).map(Number),key=s+'.'+o;
   if(s<1||s>count||o<1||o>outputs||h<1||h>31||heads.has(key))throw Error('Повтор или неверный номер '+entry);
   heads.set(key,h);
  }
  return Array.from({length:count},(_,i)=>{
   const row=Array.from({length:outputs},(_,j)=>heads.get((i+1)+'.'+(j+1))??(j+1));
   if(new Set(row).size!==outputs||row.some(h=>h>32))throw Error('Server '+(i+1)+' · повтор или неверный head');
   return row
  })
 }
 function feedError0534(r){
  const msg=String(r.message||r.serverResponse?.status?.message||r.status||'Ошибка Designer');
  const cause=msg.match(/ValueError:\s*([^\r\n]+)/)?.[1]||msg;
  return cause.replace(/^Configure missing head /,'Отсутствует head ')
   .replace(/^Missing head gap:.*/,'Создай предыдущие heads по порядку')
   .replace(/^Invalid Feed source /,'Проверь тип и растр источника ')
   .replace(/^Overlapping planned output rectangles/,'Планируемые прямоугольники пересекаются')
   .replace(/^Active project or Stage changed.*/,'Проект или Stage изменился. Обнови данные Machine.')
   .replace(/^Feed changed since preview/,'Feed Scene изменена после просмотра. Проверь план заново.')
 }
 function feedState0534(g,h){
  if(!g.feed.heads.some(c=>c.head===h))return 'Head отсутствует';
  const n=(g.feed.rects||[]).filter(r=>r.head===h).length;
  return n?'Занято · FeedRect '+n:'Свободно в Feed Scene'
 }
 function feedCSV0534(groups){
  const quote=v=>{let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  const rows=[['Server','Machine','Machine UID','Out','Head','PJ / LED','Raster','Статус']];
  for(const g of groups)for(const t of g.tiles)rows.push([t.server,g.label,g.machineUid,t.output,t.head,t.name,t.headSize.join('x'),g.machineUid?'План · '+feedState0534(g,t.head)+' · коммутация не проверена':'Виртуальный план']);
  return '\ufeff'+rows.map(r=>r.map(quote).join(';')).join('\r\n')
 }
 function feedBinding0534(inv,groups){
  return JSON.stringify([inv.identity,groups.map(g=>[g.machineUid,g.role,g.feed.uid,g.feed.path,g.routes,g.feed.heads.map(h=>[h.head,h.name,h.resolution])])])
 }
 function feedRasters0534(cfg,text){
  const overrides={};
  for(const entry of text.split(/[;\n]+/).filter(x=>x.trim())){const m=entry.trim().match(/^(\d+)\.(\d+)\s*=\s*(\d+)\s*[x×]\s*(\d+)$/i);if(!m)throw Error('Растр: формат 1.1=1920x1200; 2.3=3840x2160');const [s,h,w,v]=m.slice(1).map(Number);if(s<1||s>cfg.count||h<1||h>cfg.outputs||w<1||v<1||w>32768||v>32768)throw Error('Растр/номер выхода вне диапазона: '+entry);const k=(s-1)*cfg.outputs+h-1;if(overrides[k])throw Error('Повтор растра '+entry);overrides[k]=[w,v]}
  return overrides;
 }
function open0310(prefill={}){
 let ep={host:'',port:80};try{Object.assign(ep,JSON.parse(localStorage.getItem('d3pb-endpoint')||'{}'))}catch{}
 const ts=showData().timelines||[];
 const screens=project.objects.filter(o=>o.visible&&o.type!=='projector'&&mediaTarget(o));
 let root='';try{root=localStorage.getItem('d3pb-mesh-root:'+ep.host)||''}catch{}
 if(prefill.host){ep.host=prefill.host;ep.port=prefill.port||80;root=prefill.root||root}let log=[],remote=null,manualRoot050=false;const mediaCache=new Map(),uploadCache=new Map();
 modal('Build / Sync · '+appVersion,'<p>Перенос проекта в Disguise. Выбери сервер и нажми Build / Sync.</p><details id="connect050" class="section"><summary>Connection / Smart Connect</summary><div class="formgrid"><div><label>IPv4</label><input id="host310" value="'+safe(ep.host)+'"></div><div><label>API port</label><input id="port310" type="number" value="'+safe(ep.port)+'"></div></div><div class="section"><h3>Smart Connect</h3><div class="row"><button id="find043">Find servers</button><select id="servers043" style="max-width:230px"><option value="">Выбрать сервер…</option></select><button id="autoRoot043">Auto project folder</button></div><p class="note">Bonjour / DNS-SD · профили успешных подключений сохраняются локально. Перенос только в Solo.</p><div id="checks043" style="display:grid;gap:4px"></div></div><label>Папка текущего проекта Windows</label><input id="root310" style="width:100%" value="'+safe(root)+'"><div class="row"><button id="probe310">Check connection</button><button id="topology050">Session info</button></div></details><p id="status310">Подключение проверяется перед переносом</p><p id="progress310" style="color:#76cba3"></p><div class="section"><label>Sync mode <select id="mode057"><option value="all">Build / Sync · All</option><option value="stage">Stage only</option><option value="mapping">Mapping only</option><option value="media">Media only</option><option value="timeline">Timeline + Media / Mapping</option><option value="feeds">Feeds only</option></select></label><button id="all312" class="primary" style="width:100%;font-size:15px;padding:12px">Build / Sync</button><p class="note">Stage · Feeds · Blend · Mapping · Media · Timeline</p></div><details class="section" id="panel0534"><summary>Feeds · серверы и выходы</summary><style>#panel0534 {min-width:0} #board0534{max-height:42vh;overflow:auto;margin:8px 0}#board0534 table{width:100%;border-collapse:collapse;font-size:12px}#board0534 th,#board0534 td{text-align:left;padding:5px;border-bottom:1px solid #354050;white-space:nowrap}#board0534 th{color:#99afc4}#board0534 select{width:auto;min-width:58px;max-width:75%}.server534{display:flex;align-items:center;gap:12px;background:#223447;padding:7px;position:sticky;top:0;z-index:1}.warning534{color:#ffc476}#summary0534{white-space:pre-line;overflow-wrap:anywhere;margin:8px 0;color:#91d9ed}</style><div><label><input id="feeds050" type="checkbox" checked> Feed layout</label> </div><div class="field"><label>Режим Feeds</label><select id="feedMode058"><option value="plan">Виртуальный план · без записи</option><option value="auto">Авто · физические или виртуальные выходы</option><option value="detached">Виртуальные Feeds в Designer · отдельные Feed Scene</option><option value="machines">Физические выходы · только Solo / Feeds only</option></select></div><p class="note" id="physicalFeedHelp080">Виртуальный режим касается только Feeds. Build All может изменить другие разделы проекта. Head 0 зарезервирован для GUI. Новые Heads не создаются. Если есть только экран управления или внешние выходы не проверены, используй виртуальный план.</p><button id="virtual0534">Рассчитать локально</button> <button id="undo0534" style="border-color:#e9a458">Откатить последние Feeds…</button><div id="undoStatus0534" role="status"></div><div class="row"><button id="feedInventory058">Прочитать выходы Designer</button><button id="feedSuggest0532">Предложить порядок</button></div><p class="note" id="machineFeedHelp080">Выбери Machine для каждого сервера. При выборе занятого номера Head два назначения меняются местами. Реальную коммутацию проверь отдельно.</p><div id="summary0534" role="status"></div><div id="board0534"></div><details><summary>Ручной ввод и растры</summary><div class="field"><label>Machine names / UID · server order</label><input id="feedMap058" placeholder="Machine A; Machine B"></div><div class="field"><label>Output raster overrides (server.output=W×H)</label><input id="headSizes058" placeholder="1.1=1920x1200; 2.2=3840x2160"></div><div class="field"><label>Server.Out → head (с нуля)</label><input id="headMap0534" placeholder="1.1=2; 1.2=1"></div><p class="note">По умолчанию Out 1 → head 1. Для перестановки укажи оба выхода. Привязка действует в режиме Machines.</p></details><div class="row"><button id="feedBind0534">Сохранить привязку</button><button id="feedCSV0534">План CSV</button></div><details id="detail0534"><summary>Данные Designer и изменения</summary><pre id="inventory0534" style="white-space:pre-wrap;max-height:240px;overflow:auto"></pre></details></details><details id="advanced050" class="section"><summary>Advanced / Settings</summary><p class="note">Перенос только в Solo. Настройки физического сигнала не применяются.</p><label><input id="pjSync058" type="checkbox"> Sync explicit projector targets (confirm)</label><div><label><input id="screenPose0522" type="checkbox" checked> Sync screen / OBJ position &amp; rotation</label></div><div><label><input id="sync050" type="checkbox"> Update existing Feed positions</label></div><div><label><input id="repair054" type="checkbox" checked> Repair reflected OBJ meshes</label><p class="note">Только совпадающие ранее экспортированные OBJ. UID экрана, положение и старый OBJ сохраняются. При необходимости переоткрой Designer.</p></div><div><label><input id="projectorPose0522" type="checkbox" checked> Sync projector position / aim</label></div><div><label><input id="calibration051" type="checkbox"> Also sync projector optics / roll (full calibration)</label><p class="note">Position / aim обновляет положение и направление существующего проектора; ручное наведение изменится. Оптика и roll сохраняются, если полная калибровка выключена. Warp, маски и точки калибровки не удаляются. Снимите галочку Position / aim, чтобы сохранить наведение Designer.</p></div><div><label><input id="blend050" type="checkbox"> Auto Blend group → Dynamic Blend (opt-in)</label><p class="note">Hotfix 057P: выключено по умолчанию для диагностики HTTP 500. Включай отдельно на копии проекта.</p></div><div class="formgrid"><div><label>Gamma (optional)</label><input id="gamma050" type="number" min="0.1" max="5" step="0.1" placeholder="Keep Designer"></div><div><label>Curve power (optional)</label><input id="power050" type="number" min="0.1" max="5" step="0.1" placeholder="Keep Designer"></div></div><div><label><input id="tracks050" type="checkbox" checked> Multiple timelines → named Tracks</label> <label><input id="newTracks051" type="checkbox" checked> Create missing Tracks</label></div><label>Physical Feed source units <select id="feedUnits050"><option value="pixels">Pixels</option><option value="normalized">Normalized</option></select></label><div class="row"><button id="report310">Save report</button><button id="reportsFolder041">Open Reports</button><button id="update311">GitHub Updates</button><button id="advanced312">Stage only / Legacy tools</button></div><label>ScreenRect units</label><select id="units310"><option value="pixels" selected>Pixels (recommended)</option><option value="normalized">Normalized UV (diagnostic)</option></select><div class="section"><h3>Content Mapping / PNG masks</h3><select id="screen310">'+screens.map(o=>'<option value="'+safe(o.id)+'">'+safe(o.name)+'</option>').join('')+'</select><button id="map310">Transfer selected Mapping + mask</button><button id="maps310">Transfer all assigned Mappings</button></div><div class="section"><h3>Timeline</h3><select id="tl310">'+ts.map(t=>'<option value="'+safe(t.id)+'">'+safe(t.name)+'</option>').join('')+'</select><label><input id="existing310" type="checkbox" checked> Update matching existing clips</label><label><input id="timing057" type="checkbox"> Sync clip start / duration (one confirmation per Timeline)</label><p class="note">Timing: только простые слои, с сохранением отчёта до изменения. Связи Clip → Layer UID сохраняются на этом Mac. При ручных изменениях после синхронизации — конфликт, без перезаписи.</p><button id="timeline310" class="primary">Build Mapping + Media + Timeline</button><p class="note">Один Timeline всегда переносится в открытый Track Designer (как отдельная кнопка). При нескольких Timeline Build / Sync использует именованные Track и при необходимости создаёт недостающие. Существующие Track не удлиняются автоматически. Повторный запуск использует совпадающие Mapping; новые раскладки получают _v02, _v03. При включённом Update обновляются только медиа и Mapping совпадающих простых клипов. Файлы до 64 MB; если Designer не зарегистрировал медиа, переоткрой тот же проект. Warp и сложные эффекты отмечаются в отчёте.</p></div></details><details id="log050" class="section"><summary>Operation report</summary><pre id="result310" style="white-space:pre-wrap;overflow:auto;max-height:34vh;background:#101114;padding:10px"></pre></details>',null,'Закрыть');
 $('#connect050').open=!ep.host;$('#status310').textContent=ep.host?'Сервер: '+ep.host+':'+ep.port+' · подключение будет проверено':'Выбери сервер в Connection';const out=v=>{log.push(v);document.getElementById('mode057')?.dispatchEvent(new CustomEvent('hyReport',{detail:v}));if(['ERROR','DESIGNER_ERROR','PREFLIGHT_ERROR','BUILD_PARTIAL','CONNECTION_ERROR'].includes(v.status)&&$('#log050'))$('#log050').open=true;const el=$('#result310');if(el){el.textContent=JSON.stringify(log,null,2);el.scrollTop=el.scrollHeight}if($('#progress310'))$('#progress310').textContent=(v.status||'')+' '+(v.phase?v.phase+' · ':'')+(v.layer||v.mapping||v.message||(v.httpStatus?'HTTP '+v.httpStatus:''))};

 const prefKey058='d3pb-build058:'+projectID300(project);let pref058={};try{pref058=JSON.parse(localStorage.getItem(prefKey058)||'{}')||{}}catch{}
 delete pref058.feedMode058;
 if(!pref058.guiProtected534){
  delete pref058.headMap0534;delete pref058.binding0534;pref058.guiProtected534=true
 }
 const ids058=['existing310','timing057','mode057','pjSync058','feedMap058','headMap0534','headSizes058'];
 for(const id of ids058){const el=$('#'+id);if(!el)continue;const a=pref058[id];if(el.type==='checkbox'&&typeof a==='boolean')el.checked=a;else if(typeof a==='string'&&(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===a)))el.value=a;el.addEventListener('change',()=>{pref058[id]=el.type==='checkbox'?el.checked:el.value;try{localStorage.setItem(prefKey058,JSON.stringify(pref058))}catch(e){say('Настройки не сохранены: '+e.message,'warn')}})}
 if(typeof project.feedRaster080==='string')$('#headSizes058').value=project.feedRaster080;
 $('#headSizes058').addEventListener('change',()=>{const value=$('#headSizes058').value.trim();try{feedRasters0534(project.server,value);if(project.feedRaster080!==value){checkpoint();project.feedRaster080=value;feedResult=null}}catch(e){say(e.message,'warn')}});
 function saveMode058(){pref058.mode057=$('#mode057').value;try{localStorage.setItem(prefKey058,JSON.stringify(pref058))}catch{}}

 const params=()=>({host:$('#host310').value.trim(),port:Number($('#port310').value),root:$('#root310').value.trim()});
 function unwrap(v){for(let i=0;i<8;i++){if(typeof v==='string'){try{v=JSON.parse(v);continue}catch{return v}}if(!v||typeof v!=='object'||v.show0310||v.show037||v.show038||v.mesh036)return v;v=v.value??v.returnValue??v.result??v; }return v}
 async function send(p,q){importedWriteGuard080(project,q);try{const info=await fetch('/bridge/info',{cache:'no-store'}).then(r=>r.json());const r=await fetch('/bridge/show/0310',{method:'POST',headers:{'X-D3PB-Token':info.token,'Content-Type':'application/json'},body:JSON.stringify({host:p.host,port:p.port,root:p.root,...q})});const v=await r.json();if(!r.ok||v.error)throw Error(v.error||r.status);const a=unwrap(v);if(!a?.show0310&&!a?.show037&&!a?.show038&&!a?.mesh036)throw Error('Bridge reply: '+JSON.stringify(a));observeDesigner080(p,q,a);return a}catch(e){observeDesigner080(p,q,null,e);throw e}}
 async function probe(p){const v=await send(p,{op:'probe'});if(v.status!=='OK'||!v.identity?.[0]){out({operation:'probe',...v});const detail=v.httpStatus?'HTTP '+v.httpStatus:v.message||'Invalid Designer identity';throw Error((v.phase?'Designer / '+v.phase+': ':'')+detail+' — см. Save report')}remote={p,v};$('#status310').textContent=v.identity.join(' / ')+' · '+v.stage.length+' объектов';return v}

 let profiles043=[];
 try{const a=JSON.parse(localStorage.getItem('d3pb-smart-profiles')||'[]');if(Array.isArray(a))profiles043=a.filter(x=>x&&typeof x.host==='string'&&Number.isInteger(x.port)).slice(0,30)}catch{}
 let choices043=[];
 function versionString043(v){return v&&typeof v==='object'?'r'+[v.major,v.minor,v.hotfix].filter(x=>x!==undefined).join('.'):'—'}
 function refreshServers043(discovered=[]){
  const merged=new Map();
  for(const x of [...profiles043,...discovered])merged.set(x.host+':'+x.port,{...merged.get(x.host+':'+x.port),...x});
  choices043=[...merged.values()];
  const sel=$('#servers043');if(!sel)return;sel.replaceChildren();
  const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=choices043.length?'Выбрать сервер…':'Нет сохранённых серверов';sel.append(placeholder);
  for(const [i,x] of choices043.entries()){const o=document.createElement('option');o.value=String(i);o.textContent=(x.name||x.host)+' · '+x.host+':'+x.port+(x.version?' · '+versionString043(x.version):'');sel.append(o)}
 }
 function invalidate043(){const c=$('#checks043');if(c)c.replaceChildren();if($('#status310'))$('#status310').textContent='Подключение не проверено';remote=null}
 function renderChecks043(r){
  const c=$('#checks043');if(!c)return;c.replaceChildren();
  for(const x of r.checks||[]){
   const row=document.createElement('div');row.style.cssText='font-size:12px;padding:4px 6px;border-radius:4px;background:#1a222b;overflow-wrap:anywhere';
   const label=document.createElement('span');label.style.color=x.ok?'#76cba3':'#ff9b80';label.textContent=(x.ok?'✓ ':'✕ ')+x.label;
   const details=document.createElement('span');details.style.color='#c1cbd2';details.textContent=' — '+(x.ok?(typeof x.value==='object'?(x.value.root||versionString043(x.value.version)||'OK'):String(x.value)):String(x.message||'Ошибка'));
   row.append(label,details);c.append(row);
  }
  if($('#status310'))$('#status310').textContent=r.ready?'Ready to Build · '+versionString043(r.version)+' · Solo':'Smart Connect: исправь отмеченную ошибку';
 }
 async function smartCheck043(p,auto=false){
  if(!p.host||!Number.isInteger(p.port)||p.port<1||p.port>65535)throw Error('Выбери IPv4 и API port');
  $('#progress310').textContent='Smart Connect: проверка маршрута, API и проекта…';
  const r=await send({...p,root:auto?'':p.root},{op:'smartConnect'});
  if(!$('#result310')||!$('#modal').open)throw Error('Cancelled');
  out({operation:'smartConnect',...r});renderChecks043(r);
  if(!r.ready){$('#connect050').open=true;throw Error('Smart Connect: '+((r.checks||[]).find(x=>!x.ok)?.message||'Проверка не пройдена'))}
  p.root=r.root;$('#root310').value=p.root;
  const entry={host:p.host,port:p.port,root:p.root,version:r.version,name:p.host};
  const known=profiles043.find(x=>x.host===p.host&&x.port===p.port);if(known?.name)entry.name=known.name;
  profiles043=[entry,...profiles043.filter(x=>x.host!==p.host||x.port!==p.port)].slice(0,30);
  try{localStorage.setItem('d3pb-smart-profiles',JSON.stringify(profiles043));localStorage.setItem('d3pb-endpoint',JSON.stringify({host:p.host,port:p.port}));localStorage.setItem('d3pb-mesh-root:'+p.host,p.root)}catch{}
  refreshServers043(choices043.filter(x=>x.host!==p.host||x.port!==p.port));
  return r
 }
 refreshServers043();
 $('#servers043').onchange=()=>{
  const value=$('#servers043').value;if(value==='')return;
  const x=choices043[Number(value)];if(!x)return;
  $('#host310').value=x.host;$('#port310').value=x.port;$('#root310').value=x.root||'';manualRoot050=false;invalidate043()
 };
 for(const id of ['#host310','#port310','#root310'])$(id).addEventListener('input',()=>{manualRoot050=id==='#root310';invalidate043()});
 $('#find043').onclick=guard(async()=>{
  $('#progress310').textContent='Поиск опубликованных Disguise Director в локальной сети…';
  const r=await send(params(),{op:'smartDiscover'});out({operation:'smartDiscover',...r});
  refreshServers043(r.servers||[]);
  $('#progress310').textContent=(r.servers||[]).length?'Найдено: '+r.servers.length+' · выбери сервер в списке':'Bonjour не обнаружил активные серверы. Введи IP вручную.';
 });
 $('#autoRoot043').onclick=guard(async()=>{const p=params();manualRoot050=false;await smartCheck043(p,true);out(await probe(p))});

 function rootFailure080(result){
  const detail=String(result?.serverResponse?.status?.message||result?.message||'');
  if(detail.includes('Active project or Stage changed'))return 'Designer отклонил сверку проекта или Stage. Проверь открытый проект и повтори проверку.';
  if(detail.includes('Wrong active project root'))return 'Designer отклонил папку текущего проекта. В разделе подключения нажми «Найти папку проекта».';
  if(result?.status==='CONNECTION_ERROR')return 'Связь с Designer потеряна при проверке папки проекта.';
  return 'Не удалось подтвердить папку проекта Windows ('+String(result?.status||'нет ответа')+'). Подробности в журнале операций.';
 }
 async function ready(p,write=true){const version=await send(p,{op:'version'});if(version.bridgeVersion!==VERSION)throw Error('Bridge '+String(version.bridgeVersion||'?')+' / требуется '+VERSION+' (UI '+appVersion+') — полностью перезапусти приложение из Applications');await smartCheck043(p,!manualRoot050);const v=await probe(p);if(write)assertSmartBindings080(project,v,true);if(!$('#result310')||!$('#modal').open)throw Error('Cancelled');try{localStorage.setItem('d3pb-endpoint',JSON.stringify({host:p.host,port:p.port}));localStorage.setItem('d3pb-mesh-root:'+p.host,p.root)}catch{}mediaCache.clear();uploadCache.clear();return v}
 function guard(fn){return async()=>{if(busy||restartRequired)return;busy=true;const from=log.length,reportProject={projectId300:projectID300(project),name:project.name};const buttons=['#all312','#map310','#maps310','#timeline310','#probe310','#update311','#advanced312','#find043','#autoRoot043','#servers043','#host310','#port310','#root310','#topology050','#feeds050','#undo0534','#virtual0534','#sync050','#screenPose0522','#projectorPose0522','#repair054','#calibration051','#newTracks051','#blend050','#gamma050','#power050','#tracks050','#feedUnits050','#units310','#tl310','#existing310','#mode057','#timing057','#pjSync058','#feedMode058','#feedMap058','#headSizes058','#headMap0534','#feedBind0534','#feedCSV0534','#feedInventory058','#feedSuggest0532'].map(id=>$(id)).filter(Boolean);for(const b of buttons)b.disabled=true;try{await fn()}catch(e){out({status:'ERROR',message:e.message||String(e)})}finally{if(localDesktop&&log.length>from&&!restartRequired){try{const saved=await saveReportDisk('Build_'+appVersion,{version:appVersion,entries:log.slice(from)},reportProject);if($('#progress310'))$('#progress310').title='Отчёт: '+saved.path}catch(e){warnWorkspace(e);if($('#progress310'))$('#progress310').title='Не удалось сохранить отчёт: '+e.message}}busy=false;for(const b of buttons)if(b.isConnected&&!restartRequired)b.disabled=false}}}let restartRequired=false;
 const key=n=>String(n||'').replace(/\\/g,'/').split('/').pop().replace(/\.apx$/i,'').toLowerCase();
 async function blobFor(a){if(typeof a.data!=='string'||!a.data.startsWith('data:'))throw Error('Media data unavailable: '+a.name);return await fetch(a.data).then(r=>r.blob())}
 async function upload(p,v,blob,folder,ext){if(!blob.size||blob.size>64*1024*1024)throw Error('Asset exceeds 64 MB pilot limit');if(!crypto.subtle)throw Error('Local secure context required');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');const cacheKey=folder+':'+hash;if(uploadCache.has(cacheKey))return uploadCache.get(cacheKey);let a;for(let off=0;off<blob.size;off+=192*1024){if(!$('#result310')||!$('#modal').open)throw Error('Cancelled');let bytes=new Uint8Array(await blob.slice(off,off+192*1024).arrayBuffer()),s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));a=await send(p,{op:'asset',identity:v.identity,folder,ext,sha:hash,total:blob.size,offset:off,data:btoa(s)});if(['READY','WAIT_REOPEN'].includes(a.status))break;if(a.status!=='PART')throw Error('Asset upload: '+JSON.stringify(a))}if(a.status==='WAIT_REOPEN'){const first=new Uint8Array(await blob.slice(0,192*1024).arrayBuffer());let str='';for(let i=0;i<first.length;i+=8192)str+=String.fromCharCode(...first.subarray(i,i+8192));for(let i=0;i<4&&a.status==='WAIT_REOPEN';i++){if(!$('#result310')||!$('#modal').open)throw Error('Cancelled');$('#progress310').textContent='Ожидаем регистрацию ресурса Designer…';await new Promise(r=>setTimeout(r,1500));a=await send(p,{op:'asset',identity:v.identity,folder,ext,sha:hash,total:blob.size,offset:0,data:btoa(str)})}}out({operation:'asset',folder,bytes:blob.size,...a});if(a.status!=='READY')throw Error('Файл передан. Designer ещё не зарегистрировал его. Переоткрой тот же проект и повтори Build.');uploadCache.set(cacheKey,a.resource);return a.resource}
 async function media(p,v,a){if(mediaCache.has(a.id))return mediaCache.get(a.id);const matches=(v.timeline?.media||[]).filter(m=>key(m.name)===key(a.name)||key(m.path)===key(a.name));if(matches.length===1){mediaCache.set(a.id,matches[0].path);return matches[0].path}if(matches.length>1)throw Error('Неоднозначное медиа '+a.name);const blob=await blobFor(a),ext=({'image/png':'.png','image/jpeg':'.jpg','video/mp4':'.mp4','video/quicktime':'.mov','video/webm':'.webm'})[blob.type];if(!ext)throw Error('Unsupported media format: '+blob.type);const result=await upload(p,v,blob,'VideoFile',ext);mediaCache.set(a.id,result);return result}
 async function maskBlob(o,r){
  const [W,H]=resolution(o),[x,y,w,h]=r?r.dst:[0,0,W,H];
  if(w>32768||h>32768||w*h>32e6)throw Error('Mask too large');
  const c=mediaCanvas(w,h),g=c.getContext('2d',{willReadFrequently:true});
  if(!g)throw Error('Mask canvas unavailable');
  const crop=(ctx,im)=>ctx.drawImage(im,x*im.naturalWidth/W,y*im.naturalHeight/H,w*im.naturalWidth/W,h*im.naturalHeight/H,0,0,w,h);
  // Geometry uses white/alpha; assigned opacity mask uses its own alpha/white/black interpretation.
  g.fillStyle='#fff';g.fillRect(0,0,w,h);
  if(o.type==='mask'){g.globalCompositeOperation='destination-in';crop(g,await imageData(o.image));g.globalCompositeOperation='source-over'}
  if(o.opacityMask022){
   const a=mediaAsset(o.opacityMask022.id);if(!a)throw Error('Assigned opacity mask missing');
   const im=await imageData(a.data),m=mediaCanvas(w,h),mg=m.getContext('2d',{willReadFrequently:true});crop(mg,im);
   const mode=o.opacityMask022.mode;if(mode!=='alpha'){
    const pixels=mg.getImageData(0,0,w,h),d=pixels.data;
    for(let i=0;i<d.length;i+=4){const l=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;d[i+3]*=mode==='black'?1-l:l}
    mg.putImageData(pixels,0,0)
   }
   g.globalCompositeOperation='destination-in';g.drawImage(m,0,0);g.globalCompositeOperation='source-over';m.width=m.height=1
  }
  g.globalCompositeOperation='destination-over';g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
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
 async function masks(p,v,o,q){if(o.type!=='mask'&&!o.opacityMask022)return q;
  // FeedRect masks are sampled per target region; no masking unrelated screens.
  for(const r of q.regions){r.mask=await upload(p,v,await maskBlob(o,r),'DxTexture','.png')}
  return q
 }
 function localTarget(v,o){checkStageType0517(o,v.stage);const matches=v.stage.filter(x=>x.kind!=='projector'&&key(x.name)===key(o.name));if(matches.length!==1)throw Error('Missing or ambiguous Stage target '+o.name);if(!matches[0].resolution||matches[0].resolution.some((x,i)=>Math.abs(x-resolution(o)[i])>.001))throw Error('Screen resolution differs '+o.name)}
 $('#advanced312').disabled=!advancedBuild;$('#advanced312').onclick=()=>{if(busy||restartRequired||!advancedBuild)return;$('#modal').close();advancedBuild.call(mainBuild)};
 $('#probe310').onclick=guard(async()=>{const p=params();await ready(p,false);out(remote.v)});
 $('#topology050').onclick=guard(async()=>{const r=await send(params(),{op:'topology050'});out(r);$('#log050').open=true;const x=r.session||{};$('#status310').textContent=(x.isRunningSolo?'Solo':'Session · read-only')+' · Director: '+(x.director?.hostname||x.director?.name||'—')+' · Actors: '+(x.actors||[]).length+' · Understudies: '+(x.understudies||[]).length});
 const useVirtualFeeds080=()=>$('#feedMode058').value==='detached'||$('#feedMode058').value==='auto'&&!inventoryCache0534?.machines.some(m=>m.physical?.outputs.length);
 const previewStyle080=document.createElement('style');
 previewStyle080.textContent=`
 .virtualHeadGrid080{display:grid;grid-template-columns:repeat(auto-fit,minmax(98px,1fr));gap:7px;padding:8px 0}
 .virtualHeadGrid080 figure{margin:0;min-width:0}
 .virtualHeadGrid080 figcaption{font-size:11px;padding:4px 2px;color:var(--muted)}
 .virtualHeadFrame080{position:relative;overflow:hidden;border:1px solid #576979;border-radius:4px;background:#141a20}
 .virtualHeadTile080{position:absolute;box-sizing:border-box;overflow:hidden;white-space:nowrap;line-height:1.2;
  padding:1px 3px;border:1px solid #a7dce5;border-radius:2px;color:#fff;background:#285c70;font-size:10px}
 .virtualHeadTile080:nth-child(3n+2){background:#665785}
 .virtualHeadTile080:nth-child(3n+3){background:#427756}
 .virtualFeedNote080{color:var(--muted)}
 `;
 $('#board0534').before(previewStyle080);
 const virtualHelp080=document.createElement('p');virtualHelp080.className='note virtualFeedNote080';virtualHelp080.hidden=true;
 virtualHelp080.textContent='«Авто» проверяет физический выход. Если его нет, Builder предлагает Virtual Heads или отдельную Feed Scene.';
 $('#summary0534').before(virtualHelp080);
 let virtualReceipt080=null;
 function virtualBoardKey080(plan){
  const {host,port}=params();
  return JSON.stringify([host,port,projectID300(project),revision,plan,$('#headSizes058').value,project.virtualServerNames080])
 }
 function renderVirtualBoard080(plan,esc){
  const cfg=project.server,board=$('#board0534'),summary=$('#summary0534');
  const current=virtualReceipt080?.key===virtualBoardKey080(plan)?virtualReceipt080.result:null;
  const overrides=feedRasters0534(cfg,$('#headSizes058').value.trim());
  const occupied=new Set(plan.tiles.map(t=>t.head)).size;
  summary.textContent=(current?.visible?'Активная Feed Scene · '+current.jobs.filter(j=>j.uid).length+' из '+cfg.count+' групп подтверждены. ':current?current.jobs.filter(j=>j.uid).length+' из '+cfg.count+' сцен подтверждены в Designer. ':'Сверь сохранённые сцены в Designer. ')+
   'Занято '+occupied+' из '+(cfg.count*cfg.outputs)+' · '+plan.tiles.length+' FeedRect. '+(current?.visible?'Virtual Heads видны в Designer рядом с GUI.':'Активная сцена и Machine не переключаются.');
  const scroll=board.scrollTop;
  board.onclick=null;
  board.innerHTML=Array.from({length:cfg.count},(_,i)=>{
   const job=current?.jobs[i],name=project.virtualServerNames080?.[i]||'Сервер '+(i+1);
   const headline=job?.uid?'Подтверждена · '+job.path.split('/').pop().replace(/\.apx$/i,''):job?'Отдельная Feed Scene ещё не создана':'Состояние не проверено';
   const diagrams=[];
   const rows=Array.from({length:cfg.outputs},(_,j)=>{
    const port=i*cfg.outputs+j,tiles=plan.tiles.filter(t=>t.head===port);
    const size=job?.heads[j]||plan.headSizes[port]||overrides[port]||plan.headResolution;
    const rects=tiles.map(t=>esc(t.name)+' · '+esc(t.dst[0]+', '+t.dst[1]+' · '+t.dst[2]+'×'+t.dst[3])).join('<br>');
    const head=job?.headIds?.[j]??j;
    const [w,h]=size;
    const marks=tiles.map(t=>{
     const [x,y,tw,th]=t.dst;
     const geometry='left:'+(100*x/w)+'%;top:'+(100*y/h)+'%;width:'+(100*tw/w)+'%;height:'+(100*th/h)+'%';
     return '<span class="virtualHeadTile080" style="'+geometry+'" title="'+esc(t.name+' · '+t.dst.join(', '))+'">'+esc(t.name)+'</span>'
    }).join('');
    diagrams.push('<figure><div class="virtualHeadFrame080" style="aspect-ratio:'+w+'/'+h+'">'+marks+'</div><figcaption>Head '+head+' · '+esc(size.join('×'))+(tiles.length?'':' · свободен')+'</figcaption></figure>');
    return '<tr><td>'+head+'</td><td>'+esc(size.join('×'))+'</td><td>'+(rects||'Свободен')+'</td></tr>'
   }).join('');
   return '<div class="server534"><b>'+esc(name)+'</b><span title="'+esc(job?.path||'')+'">'+esc(headline)+'</span></div><div class="virtualHeadGrid080">'+diagrams.join('')+'</div><table><thead><tr><th>Head</th><th>Растр</th><th>Источник · X/Y · ширина × высота</th></tr></thead><tbody>'+rows+'</tbody></table>'
  }).join('');
  board.scrollTop=scroll;
  if(plan.problems.length)summary.textContent+=' Ошибки плана: '+plan.problems.map(t=>t.name+' · '+t.reason).join('; ')
 }
 let inventoryCache0534=null;
 const board0534=$('#board0534');
 function renderBoard0534(){
  const inv=inventoryCache0534,cfg=project.server,summary=$('#summary0534');
  const ids=$('#feedMap058').value.split(';').map(x=>x.trim());
  const esc=x=>safe(String(x??''));
  const scroll=board0534.scrollTop;
  try{
   const virtual=useVirtualFeeds080();
   virtualHelp080.hidden=!virtual;
   for(const id of ['physicalFeedHelp080','machineFeedHelp080']){const hint=$('#'+id);if(hint)hint.hidden=virtual}
   $('#virtualRecheck080').hidden=!virtual;
   for(const id of ['feedSuggest0532','undo0534','feedBind0534','inventory0534','undoStatus0534'])$('#'+id).hidden=virtual;
   const plan=feedPlan050();
   if(virtual){renderVirtualBoard080(plan,esc);return}
   const routes=heads0534($('#headMap0534').value,cfg.count,cfg.outputs);
   const options=inv?.machines.filter(m=>m.uid&&!m.error&&m.feed?.uid)||[];
   let used=0;
   const sections=Array.from({length:cfg.count},(_,i)=>{
    const id=ids[i],choices=options.filter(m=>id&&(m.uid===id||m.name.toLowerCase()===id.toLowerCase()));
    const m=choices.length===1?choices[0]:null;
    const select='<select aria-label="Machine для сервера '+(i+1)+'" data-machine="'+i+'" '+(!options.length?'disabled':'')+'><option value="">Выбрать Machine</option>'+options.map((x,j)=>'<option value="'+j+'" '+(x===m?'selected':'')+'>'+esc(x.name)+' · '+esc(x.role)+' · '+esc(x.uid)+'</option>').join('')+'</select>';
    const rows=Array.from({length:cfg.outputs},(_,j)=>{
     const h=routes[i][j],heads=m?.feed.heads||[],head=heads.find(c=>c.head===h);
     const tiles=plan.tiles.filter(t=>t.server===i+1&&t.output===j+1);
     if(tiles.length)used++;
     const raster=tiles[0]?.headSize.join('×'),actual=head?.resolution.join('×');
     const mismatch=raster&&actual&&raster!==actual;
     const status=!m?'Нет привязки':mismatch?'Разный растр':!m.physical?.outputs.some(o=>o.head===h)?'Физический выход не подтверждён':feedState0534(m,h);
     const warn=m&&(!head||mismatch||m.feed.rects.some(r=>r.head===h));
     const values=[...new Set([h,...(m?.physical?.outputs||[]).map(c=>c.head)])].filter(n=>n>0&&n<=31).sort((a,b)=>a-b);
     return '<tr><td>'+(j+1)+'</td><td>'+esc(tiles.map(t=>t.name).join(', ')||'—')+'</td><td>'+(raster||'—')+'</td><td><select aria-label="Head S'+(i+1)+'.'+(j+1)+'" data-head="'+i+','+j+'" '+(!m?'disabled':'')+'>'+values.map(n=>'<option '+(n===h?'selected':'')+' value="'+n+'">'+esc(m?.physical?.outputs.find(o=>o.head===n)?.name||String(n))+'</option>').join('')+'</select></td><td>'+esc(actual||'—')+'</td><td class="'+(warn?'warning534':'')+'">'+esc(status)+'</td></tr>'
    }).join('');
    return '<div class="server534"><b>Server '+(i+1)+'</b>'+select+'</div><table><thead><tr><th>Out</th><th>Источник</th><th>План</th><th>Head</th><th>Designer</th><th>Feed Scene</th></tr></thead><tbody>'+rows+'</tbody></table>'
   });
   board0534.innerHTML=sections.join('');
   board0534.scrollTop=scroll;
   const issues=plan.problems.map(t=>t.name+' · '+t.reason);
   let confirmed=false,state='Локальный план · прочитай Machine для сопоставления';
   if(inv){
    try{
     const groups=routes0534(inv,plan);
     confirmed=pref058.binding0534===feedBinding0534(inv,groups);
     state=confirmed?'Привязка подтверждена':'Черновик · проверь и сохрани привязку';
    }catch(e){state=e.message}
   }
   const opt=$('#feedMode058').querySelector('[value=machines]');
   opt.disabled=!confirmed||!!issues.length||!used;
   if(opt.disabled&&$('#feedMode058').value==='machines')$('#feedMode058').value='plan';
   summary.textContent=[(inv?inv.identity.join(' / ')+' · ':'')+state,'Назначено выходов: '+used+' из '+cfg.count*cfg.outputs+' · Без назначения: '+(cfg.count*cfg.outputs-used),...issues].join('\n');
   board0534.onchange=e=>{
    if(busy){renderBoard0534();return}
    const el=e.target;
    if(el.dataset.machine!==undefined){
     const names=Array.from({length:cfg.count},(_,i)=>ids[i]||'');
     names[+el.dataset.machine]=el.value===''?'':options[+el.value].uid;
     $('#feedMap058').value=names.join(';');
    }else if(el.dataset.head){
     const [i,j]=el.dataset.head.split(',').map(Number),row=routes[i],other=row.indexOf(+el.value);
     if(other>=0)row[other]=row[j];
     row[j]=+el.value;
     $('#headMap0534').value=routes.flatMap((r,s)=>r.flatMap((h,k)=>h===k+1?[]:[(s+1)+'.'+(k+1)+'='+h])).join('; ');
    }
    renderBoard0534()
   }
  }catch(e){$('#feedMode058').querySelector('[value=machines]').disabled=true;summary.textContent=e.message;board0534.replaceChildren()}
 }
 for(const id of ['feedMap058','headMap0534','headSizes058'])$('#'+id).addEventListener('change',renderBoard0534);
 for(const id of ['host310','port310'])$('#'+id).addEventListener('input',()=>{
  inventoryCache0534=null;$('#inventory0534').textContent='';renderBoard0534()
 });
 $('#feedMode058').addEventListener('change',renderBoard0534);
 $('#panel0534').addEventListener('toggle',()=>{if($('#panel0534')?.open)renderBoard0534()});
 async function inventory0534(){
  inventoryCache0534=null;renderBoard0534();$('#inventory0534').textContent='';
  const p=params(),v=await probe(p),inv=await send(p,{op:'inventory058',identity:v.identity});
  assertOpen();
  if(inv.status!=='OK'||!Array.isArray(inv.machines))throw Error(feedError0534(inv));
  const lines=inv.machines.flatMap(m=>m.error?['Ошибка: '+m.error]:[
   m.name+' · '+m.role+' · UID '+m.uid+' · '+(m.feed?.path||'нет Feed Scene'),
   ...(m.feed?.heads||[]).map(h=>'  '+(h.head===0?'GUI':m.physical?.outputs.find(o=>o.head===h.head)?.name||'Head '+h.head+' · без подтверждения физического выхода')+' · '+h.name+' · '+h.resolution.join('×')+' · FeedRect: '+m.feed.rects.filter(r=>r.head===h.head).length)
  ]);
  $('#inventory0534').textContent=['Designer · Machine / Feed Scene / физические выходы',...lines].join('\n');
  inventoryCache0534=inv;renderBoard0534();out({operation:'feedInventory',...inv});return inv
 }
 function routes0534(inv,plan){
  const groups=feedRoutes0534(inv,plan,$('#feedMap058').value,$('#headMap0534').value,false);
  for(const g of groups){const m=inv.machines.find(m=>m.uid===g.machineUid);if(g.tiles.some(t=>!m.physical?.outputs.some(h=>h.head===t.head)))throw Error('Физический выход не подтверждён: '+g.label)}
  return groups
 }
 $('#feedMode058').querySelector('[value=machines]').disabled=true;
 $('#feedMode058').value='plan';
 const namesField=document.createElement('label'),namesInput=document.createElement('input');
 namesField.textContent='Названия виртуальных серверов через , или ; ';
 namesInput.type='text';namesInput.value=(project.virtualServerNames080||[]).join('; ');
 namesInput.onchange=()=>{
  const names=namesInput.value.split(/[,;]/).map(v=>v.trim()).slice(0,project.server.count);
  if(names.some(v=>v.length>100||/[\x00-\x1f]/.test(v))){say('Название сервера должно содержать до 100 символов.','warn');return}
  change(()=>{project.virtualServerNames080=names});renderBoard0534()
 };
 namesField.append(namesInput);$('#panel0534').querySelector('summary').after(namesField);
 const recheck=document.createElement('button');recheck.id='virtualRecheck080';recheck.type='button';recheck.textContent='Сверить виртуальные выходы';recheck.hidden=true;
 $('#virtual0534').after(recheck);
 recheck.onclick=guard(async()=>{
  virtualReceipt080=null;renderBoard0534();
  const p=params(),before=virtualBoardKey080(feedPlan050()),v=await probe(p);
  assertOpen();
  const request=virtualFeedRequest080(v);
  let preview=null;
  if($('#feedMode058').value==='auto'){
   const visible=await send(p,{...request,op:'visibleVirtual080'});
   if(visible.status!=='VISIBLE_UNAVAILABLE')preview=visibleReceipt080(visible,request)
  }
  if(!preview)preview=await send(p,request);
  assertOpen();
  if(before!==virtualBoardKey080(feedPlan050()))throw Error('План изменился. Выполни сверку ещё раз.');
  showVirtualReceipt080(preview,request);
  out({operation:'virtualFeedReadback',...preview})
 });
 $('#virtual0534').onclick=()=>{$('#feedMode058').value='plan';renderBoard0534()};
 $('#undo0534').onclick=guard(async()=>{
  const status=$('#undoStatus0534');
  $('#feedMode058').value='plan';
  try{
   status.textContent='Проверяю последнюю запись…';
   const p=params(),v=await probe(p);
   const request={op:'feedUndo0534',identity:v.identity};
   const check=await send(p,{...request,preview:true});
   if(check.status!=='UNDO_READY')throw Error(feedError0534(check));
   if(!confirm(['Вернуть предыдущую раскладку Feeds?',...v.identity,...check.feeds,'Будут отменены только последние изменения Builder.'].join('\n'))){
    status.textContent='Откат отменён';return
   }
   assertOpen();
   const result=await send(p,{...request,confirmUndo:true,batch:check.batch});
   out({operation:'feedUndo0534',...result});
   if(result.status!=='RESTORED')throw Error(feedError0534(result));
   inventoryCache0534=null;renderBoard0534();status.textContent='Предыдущие Feeds восстановлены и проверены.'
  }catch(e){status.textContent=e.message;throw e}
 });
 $('#feedInventory058').onclick=guard(inventory0534);
 $('#feedBind0534').onclick=guard(async()=>{
  const inv=await inventory0534(),plan=feedPlan050(),groups=routes0534(inv,plan);
  const summary=groups.map((g,i)=>'S'+(i+1)+' → '+g.label+' ['+g.machineUid+'] · '+g.routes.map((h,k)=>(k+1)+'→'+h).join(', '));
  const occupancy=groups.flatMap((g,i)=>g.routes.map((h,k)=>{
   const names=g.tiles.filter(t=>t.output===k+1).map(t=>t.name);
   return 'S'+(i+1)+'.'+(k+1)+' → '+g.label+' / head '+h+' · '+feedState0534(g,h)+' · '+(names.join(', ')||'не назначен')
  }));
  $('#inventory0534').textContent+='\n'+[...occupancy,...plan.problems.map(t=>t.name+' · '+t.reason)].join('\n');
  if(!confirm(['Сохранить привязку к этой сцене?',...inv.identity,...summary,'Out → head. Записи в Designer нет.'].join('\n')))return;
  $('#feedMode058').value='plan';
  for(const id of ['feedMap058','headMap0534','headSizes058'])pref058[id]=$('#'+id).value;
  const binding0534=feedBinding0534(inv,groups);
  localStorage.setItem(prefKey058,JSON.stringify({...pref058,binding0534}));
  pref058.binding0534=binding0534;renderBoard0534();
  $('#inventory0534').textContent+='\nПривязка сохранена\n'+summary.join('\n')
 });
 $('#feedCSV0534').onclick=guard(async()=>{
  const plan=feedPlan050(),inv=inventoryCache0534;
  if(plan.problems.length||!plan.tiles.length)throw Error('Неполный план: '+plan.problems.map(t=>t.name+' '+t.reason).join(', '));
  let groups;
  if(inv){try{groups=routes0534(inv,plan);if(pref058.binding0534!==feedBinding0534(inv,groups))groups=null}catch{}}
  if(!groups)groups=[{label:'',machineUid:'',feed:{heads:[]},tiles:plan.tiles.map(t=>({...t,head:''}))}];
  download('Feeds_plan.csv',feedCSV0534(groups),'text/csv;charset=utf-8')
 });
 $('#feedSuggest0532').onclick=guard(async()=>{const inv=await inventory0534();const ms=feedMachineProposal0532(inv,project.server.count);const proposal=ms.map((m,i)=>({server:i+1,name:m.name,uid:m.uid,feed:m.feed.path}));out({operation:'feedMachineProposal0532',status:'PLANNED',proposal});if(!confirm('Предлагаемый порядок Machine (по именам):\n'+proposal.map(m=>'Server '+m.server+' → '+m.name+' / '+m.feed).join('\n')+'\nПроверь физическую коммутацию. Только заполнить настройки? Feed Scene не изменяется.'))return;$('#feedMap058').value=ms.map(m=>m.uid).join('; ');renderBoard0534();$('#feedMode058').value='plan';for(const id of ['feedMap058']){pref058[id]=$('#'+id).value}try{localStorage.setItem(prefKey058,JSON.stringify(pref058))}catch{}out({operation:'feedMachineProposal0532',status:'CONFIGURED',proposal,message:'No remote writes; use Feeds only / preview'});});
 $('#reportsFolder041').onclick=()=>showFolder('reports');
 $('#report310').onclick=()=>{if(!log.length){say('В этом окне нет новых операций. Открываю сохранённые отчёты.','warn');if(localDesktop)showFolder('reports');return}return download('D3PB_Show_'+appVersion+'_report.json',JSON.stringify({version:appVersion,entries:log},null,2),'application/json')};
 $('#update311').onclick=guard(async()=>{const p=params(),check=await send(p,{op:'updateCheck'});out(check);if(!check.available){$('#progress310').textContent='Актуальная версия '+check.current;return}if(!confirm('Установить '+check.latest+' из GitHub? После установки закрой и запусти приложение.'))return;await verifiedSave0512(true);const result=await send(p,{op:'updateInstall',expected:check.sha256});out(result);if(result.status==='RESTART_REQUIRED'){restartRequired=true;$('#progress310').textContent='Обновлено до '+result.current+' · Закрой приложение Cmd+Q и запусти заново.';$('#map310').disabled=$('#maps310').disabled=$('#timeline310').disabled=true}});
 $('#map310').onclick=guard(async()=>{const p=params(),v=await ready(p),o=screens.find(x=>x.id===$('#screen310').value);if(!o)throw Error('Select screen');localTarget(v,o);const a=mediaAsset(o.contentMap?.[0]?.assetId||o.mediaId)||(o.type==='mask'||o.opacityMask022?{id:'mask',name:o.name,w:resolution(o)[0],h:resolution(o)[1]}:null);if(!a)throw Error('Assign media first');const q=plan(o,a,o.mediaFit||'native');if(!confirm('Перенести Mapping / маски '+o.name+' в Solo-проект '+v.identity[0]+'?'))return;out(await send(p,{op:'mapping2',identity:v.identity,...await masks(p,v,o,q)}))});
 $('#maps310').onclick=guard(async()=>{const p=params(),v=await ready(p);if(!confirm('Перенести назначенные Mapping и маски в Solo-проект '+v.identity[0]+'?'))return;for(const o of screens){if(!$('#result310')||!$('#modal').open)throw Error('Cancelled');try{const a=mediaAsset(o.contentMap?.[0]?.assetId||o.mediaId)||(o.type==='mask'||o.opacityMask022?{id:'mask',name:o.name,w:resolution(o)[0],h:resolution(o)[1]}:null);if(!a)continue;localTarget(v,o);const q=plan(o,a,o.mediaFit||'native');const result=await send(p,{op:'mapping2',identity:v.identity,...await masks(p,v,o,q)});out(result);if(result.status==='DESIGNER_ERROR')return}catch(e){out({status:'SKIPPED',screen:o.name,reason:e.message})}}});
 async function buildTimeline(p,v,tl,targetTrack=null){const startLog=log.length;if(!tl||!(targetTrack?.uid||v.timeline?.uid))throw Error('Select Timeline and Track');const destination=targetTrack?.path||v.timeline.path;out({operation:'timeline',status:'TRACK_TARGET',timeline:tl.name,track:destination,trackUid:targetTrack?.uid||v.timeline.uid,active:!targetTrack||targetTrack.uid===v.timeline?.uid});const jobs=[],names=new Set();for(const c of tl.clips||[]){for(const id of c.targets||[]){try{const o=screens.find(x=>x.id===id),a=mediaAsset(c.assetId);if(!o||!a)throw Error('Missing target/media');if(c.inPoint||c.opacity!==1||c.blend!=='source-over')throw Error('Advanced clip settings not implemented');localTarget(v,o);const n=c.targets.length>1?c.name+' · '+o.name:c.name;if(names.has(n.toLowerCase()))throw Error('Duplicate layer name');names.add(n.toLowerCase());jobs.push({o,a,c,n,q:plan(o,a,c.fit||'stretch')})}catch(e){out({status:'SKIPPED',clip:c.name,target:id,reason:e.message})}}}
  if(!jobs.length){out({status:'EMPTY'});return}const updateExisting=$('#existing310').checked,prepared=[],claimed057=new Set();for(const j of jobs){if(!$('#result310')||!$('#modal').open)throw Error('Cancelled');try{$('#progress310').textContent='Подготовка '+j.n;const mp=await media(p,v,j.a),q=await masks(p,v,j.o,j.q);prepared.push({...j,mp,q})}catch(e){out({status:'ERROR',clip:j.n,message:e.message})}}if(prepared.length!==jobs.length){out({status:'MEDIA_NOT_READY',message:'Ресурсы подготовлены частично. Timeline не изменён. Повтори Build после регистрации файлов.'});return}const trackUid=targetTrack?.uid||v.timeline.uid,bindings057=new Map(),reserved057=new Map(),pending058=[];
  for(const j of prepared){
   if(!projectID300(project)||!tl.id||!j.c.id||!j.o.id)throw Error('Missing stable project/clip/target ID');
   const bindingKey='d3pb-layer057:'+JSON.stringify([p.host,p.port,p.root,v.identity,trackUid,projectID300(project),tl.id,j.c.id,j.o.id]);
   let binding=null;try{binding=JSON.parse(localStorage.getItem(bindingKey)||'null')}catch(e){throw Error('Layer binding storage unavailable')}
   if(binding?.uid){if(reserved057.has(binding.uid))throw Error('Two clips linked to the same Layer UID; no Timeline changes');reserved057.set(binding.uid,bindingKey)}
   bindings057.set(j,{bindingKey,binding});
  }

  // 0511: read-only recovery scan before any Timeline layer writes.
  const recovery0511=new Map(),blocked0511=new Set();
  function payload0511(j){
   const {bindingKey,binding}=bindings057.get(j);
   return {op:'timeline2',identity:v.identity,...j.q,trackUid,trackPath:targetTrack?.path||'',mediaPath:j.mp,layerName:j.n,updateExisting,syncTiming:$('#timing057').checked,start:j.c.start,duration:j.c.duration,layerUid:binding?.uid||'',baseline:binding,claimedUids:[...new Set([...claimed057,...Array.from(reserved057).filter(([id,k])=>k!==bindingKey).map(([id])=>id)])]};
  }
  for(const j of prepared){
   const {bindingKey,binding}=bindings057.get(j);if(!binding?.uid)continue;
   assertOpen();const r=await send(p,{...payload0511(j),recoveryCheck:true});
   if(r.status==='BINDING_OK')continue;
   if(r.status==='RECOVERY_PREVIEW'){
    if(r.recoveryExpected!=='create'){
     if(!r.before?.uid||r.before.uid!==r.recoveryExpected||reserved057.has(r.before.uid)){
      blocked0511.add(j);out({status:'LAYER_CONFLICT',operation:'timeline',layer:j.n,message:'Recovery UID already reserved'});continue
     }
     reserved057.set(r.before.uid,bindingKey)
    }
    recovery0511.set(j,r);out({...r,operation:'timeline',timeline:tl.name,track:destination,clipId:j.c.id,targetId:j.o.id});continue
   }
   blocked0511.add(j);out({...r,operation:'timeline',timeline:tl.name,track:destination,clipId:j.c.id,targetId:j.o.id});
   if(['DESIGNER_ERROR','CONNECTION_ERROR','ERROR'].includes(r.status))throw Error('Recovery preflight stopped; no Timeline layer changes')
  }
  if(recovery0511.size){
   const rows=[...recovery0511].map(([j,r])=>({name:j.n,clipId:j.c.id,targetId:j.o.id,binding:bindings057.get(j).binding,action:r.recoveryExpected,before:r.before}));
   const lines=rows.slice(0,20).map(r=>r.name+' — '+(r.action==='create'?'создать отсутствующий слой':'восстановить связь UID'));
   if(!confirm('Восстановить '+rows.length+' связей Timeline '+tl.name+'?\n'+lines.join('\n')+(rows.length>20?'\n… ещё '+(rows.length-20):'')+'\nСуществующие неоднозначные или изменённые слои не перезаписываются.')){
    for(const j of recovery0511.keys()){blocked0511.add(j);out({status:'SKIPPED',operation:'timeline',layer:j.n,message:'Recovery declined'})}
   }else{
    const backup=await saveReportDisk('Timeline_recovery_before_0511',{identity:v.identity,track:destination,changes:rows});out({status:'BACKUP_SAVED',operation:'timelineRecovery',path:backup.path,count:rows.length})
   }
  }
  for(const j of prepared){if(blocked0511.has(j))continue;if(!$('#result310')||!$('#modal').open)throw Error('Перенос остановлен пользователем');$('#progress310').textContent='Перенос '+j.n;
   const {bindingKey,binding}=bindings057.get(j);
   const payload=payload0511(j);if(recovery0511.has(j))payload.recoveryExpected=recovery0511.get(j).recoveryExpected;
   let result=await send(p,payload);
   if(result.status==='TIMING_PREVIEW'){
    out({...result,operation:'timeline',timeline:tl.name,track:destination});
    if(!result.before?.uid||claimed057.has(result.before.uid))throw Error('Duplicate preview Layer UID');
    claimed057.add(result.before.uid);pending058.push({j,payload,bindingKey,before:result.before,desired:result.desired});continue;
   }
   out({...result,operation:'timeline',timeline:tl.name,track:destination,clipId:j.c.id,targetId:j.o.id});
   if(['CREATED','UPDATED','EXISTING'].includes(result.status)){
    if(!result.layerState?.uid)throw Error('Layer UID readback unavailable; sync stopped');
    claimed057.add(result.layerState.uid);try{localStorage.setItem(bindingKey,JSON.stringify(result.layerState))}catch(e){throw Error('Unable to persist Layer UID binding; sync stopped')}
   }
   if(result.status==='TIMELINE_ROLLBACK_FAILED')throw Error('Timeline rollback failed; check layer before any further sync');
   if(['DESIGNER_ERROR','CONNECTION_ERROR'].includes(result.status))return}
  if(pending058.length){
   const lines=pending058.slice(0,20).map(x=>x.j.n+': '+x.before.start+' + '+x.before.length+' → '+x.desired.start+' + '+x.desired.length+' beats');
   if(confirm('Синхронизировать время '+pending058.length+' слоёв в '+tl.name+'?\n'+lines.join('\n')+(pending058.length>20?'\n… ещё '+(pending058.length-20)+' (полный список в отчёте)':'')+'\nСлои не пересоздаются.')){
    const backup=await saveReportDisk('Timeline_before_058',{identity:v.identity,track:destination,changes:pending058.map(x=>({clipId:x.j.c.id,targetId:x.j.o.id,before:x.before,desired:x.desired}))});out({status:'BACKUP_SAVED',operation:'timeline',path:backup.path,count:pending058.length});
    for(const x of pending058){assertOpen();const {j,payload,bindingKey,before}=x;const r=await send(p,{...payload,claimedUids:[...new Set([...payload.claimedUids,...claimed057])].filter(uid=>uid!==before.uid),timingExpected:before});out({...r,operation:'timeline',timeline:tl.name,track:destination,clipId:j.c.id,targetId:j.o.id});if(['UPDATED','EXISTING'].includes(r.status)){if(r.layerState?.uid!==before.uid)throw Error('Layer UID changed; stopped');localStorage.setItem(bindingKey,JSON.stringify(r.layerState))}else if(['DESIGNER_ERROR','CONNECTION_ERROR','TIMELINE_ROLLBACK_FAILED'].includes(r.status))throw Error('Timing update stopped; inspect report')}
   }else for(const x of pending058)out({status:'SKIPPED',operation:'timeline',layer:x.j.n,message:'Timing change declined'});
  }
  const batch=log.slice(startLog);out({status:'BATCH_FINISHED',timeline:tl.name,track:destination,created:batch.filter(x=>x.layer&&x.status==='CREATED').length,updated:batch.filter(x=>x.status==='UPDATED').length,reused:batch.filter(x=>x.layer&&x.status==='EXISTING').length,issues:batch.filter(x=>['SKIPPED','NAME_EXISTS','TIMING_CONFLICT','LAYER_CONFLICT','ERROR','DESIGNER_ERROR','CONNECTION_ERROR','TIMELINE_RESTORED','TIMELINE_ROLLBACK_FAILED'].includes(x.status)).length})
 }

 function stagePlan312(){
  const raw=project.objects.filter(o=>o.visible),names=new Set(),meshes=[],native=[],unsupported=[];
  if(!project.projectId300)throw Error('Сначала сохрани проект');
  const complex=o=>['ring','curve','mask'].includes(o.type)||o.type==='model'&&o.mapped;
  const kind=stageKind0517;
  const target=raw.find(o=>o.id===project.target),targetKind=target&&kind(target);
  const fields=['id','name','type','cols','rows','cabW','cabH','pxW','pxH','arc','width','height','geometry','maskRects','mapped','hasUV','vertices','uvs','faces','scale','pos','rot'];
  for(const o of raw){const n=key(o.name);if(!n||names.has(n))throw Error('Повторяющееся имя Stage: '+o.name);names.add(n);const k=kind(o);
   if(!k){unsupported.push({name:o.name,type:o.type});continue}
   const expected=resolution(o).slice();
   const shape=rounded101(o);
   if(shape){
    const [x,y,z]=o.rot,rot=Math.abs(Math.abs(x)-90)<=1e-6&&Math.abs(y)<=1e-6&&Math.abs(z)<=1e-6?[-x,0,0]:o.rot.slice();
    meshes.push({name:o.name,kind:k,expected,body:{id:o.id,name:o.name,type:'model',meshRole0517:k,
     pos:o.pos.slice(),rot,scale:o.scale,pxW:expected[0],pxH:expected[1],...clone(shape.model)}});
    continue;
   }
   if(complex(o)){meshes.push({name:o.name,kind:k,expected,body:{...Object.fromEntries(fields.filter(x=>o[x]!==undefined).map(x=>[x,clone(o[x])])),...(cubeUVMode0520(o)?{uvExport0515:cubeUVMode0520(o)}:{}),...(iceDesign0531(o)?{rot:iceRotation0531(o)}:{}),meshRole0517:k}});continue}
   const q={id:o.id,name:o.name,kind:k,pos:o.pos.slice(),rot:o.rot.slice(),resolution:expected};
   if(k==='projector'){q.aim=o.aim.slice();q.throw=o.throw;q.shift=[o.shiftX||0,o.shiftY||0];q.roll=o.roll||0;const t=pjTargets058(o)[0],k=t&&kind(t);if(t?.visible&&['led','surface'].includes(k)){q.target=t.id;q.targetKind=k;q.targetName=t.name}}
   else q.size=dimensions(o).map(v=>v*o.scale);
   native.push({name:o.name,kind:k,expected,body:q});
  }
  native.sort((a,b)=>Number(a.kind==='projector')-Number(b.kind==='projector'));
  return {objects:[...meshes.map(x=>({...x,mesh:true})),...native],unsupported,projectId:project.projectId300}
 }
 function sameIdentity(a,b){return JSON.stringify(a)===JSON.stringify(b)}
 function assertOpen(){if(!$('#result310')||!$('#modal').open)throw Error('Перенос остановлен пользователем')}
 async function legacy(p,route,body){
  if(project.technicalImport080)throw Error("Импортированный проект: запись заблокирована");
  const info=await fetch('/bridge/info',{cache:'no-store'}).then(r=>r.json());
  const r=await fetch('/bridge/'+route,{method:'POST',headers:{'X-D3PB-Token':info.token,'Content-Type':'application/json'},body:JSON.stringify({host:p.host,port:p.port,...body})});
  const v=await r.json();if(!r.ok||v.error)throw Error(v.error||r.status);
  let a=v;for(let i=0;i<8;i++){if(typeof a==='string'){try{a=JSON.parse(a);continue}catch{return a}}if(!a||typeof a!=='object'||a.mesh036||a.readback||typeof a.status==='string')return a;const b=a.value??a.returnValue??a.result;if(b===undefined||b===a)return a;a=b}return a
 }
 function stageMatch(v,j){
  const matches=v.stage.filter(o=>key(o.name)===key(j.name));
  if(matches.length>1)throw Error('Неоднозначный объект Stage '+j.name);
  if(!matches.length)return false;
  const o=matches[0];if(o.kind!==j.kind||!Array.isArray(o.resolution)||o.resolution.length!==j.expected.length||o.resolution.some((x,i)=>Math.abs(x-j.expected[i])>.001))throw Error('Существующий Stage отличается: '+j.name+'; не перезаписан');
  return true
 }
 async function checkedProbe(p,identity){assertOpen();const fresh=await probe(p);if(!sameIdentity(fresh.identity,identity))throw Error('Активный проект Designer изменился; перенос остановлен');assertSmartBindings080(project,fresh);return fresh}
 // D3PB_057P: read-only audit of live projectors after each phase.
 async function auditProjectors057P(p,v,plan,phase,baseline=null,strict=true,desired=null){
  const expected=plan.objects.filter(j=>j.kind==='projector');
  if(!expected.length)return new Map();
  assertOpen();const r=await send(p,{op:'projectorAudit051',identity:v.identity});
  if(r.status!=='OK'||!sameIdentity(r.identity,v.identity)||!Array.isArray(r.projectors)){
   out({operation:'projectorAudit057P',phase,status:'STAGE_ERROR',result:r});throw Error('Projector audit unavailable: '+phase)
  }
  const found=new Map(),problems=[];
  for(const j of expected){
   const a=r.projectors.filter(x=>key(x.name)===key(j.name));
   const stageRows=v.stage.filter(x=>key(x.name)===key(j.name)&&x.kind==='projector');
   if(a.length!==1||a[0]?.error||!a[0]?.uid||!a[0]?.path||stageRows.length!==1){
    problems.push({name:j.name,reason:'Projector missing, ambiguous or unreadable',live:a.length,stage:stageRows.length});continue
   }
   const x=a[0];found.set(key(j.name),x);
   if(!Array.isArray(x.resolution)||x.resolution.length!==j.expected.length||x.resolution.some((n,i)=>Math.abs(n-j.expected[i])>.001))problems.push({name:j.name,reason:'Resolution mismatch'});
   const prior=baseline?.get(key(j.name));if(prior&&(prior.uid!==x.uid||prior.path!==x.path))problems.push({name:j.name,reason:'UID or resource path changed',before:prior.uid,after:x.uid});
   const target=desired?.get(key(j.name));if(target&&!projectorReadback0522(x,target))problems.push({name:j.name,reason:'Projector pose/optics readback mismatch',desired:target,actual:x});
  }
  out({operation:'projectorAudit057P',phase,status:problems.length?(strict?'STAGE_ERROR':'AUDIT_BEFORE'):'AUDIT_OK',expected:expected.map(j=>j.name),projectors:r.projectors,problems});
  if(strict&&problems.length)throw Error('Stage projector verification failed after '+phase+'; дальнейшие операции остановлены. См. отчёт.');
  return found
 }
 function projectorRequest0516(j,v,plan){
  const o=project.objects.find(x=>x.id===j.body.id);
  if(!o||o.type!=='projector')throw Error('Projector missing in local project: '+j.name);
  const ts=pjTargets058(o);
  if(Array.isArray(o.targetIds058)&&(ts.length!==o.targetIds058.length||ts.some(t=>!t.visible)))throw Error('Projector target hidden or missing: '+j.name);
  const targets=ts.map(t=>{const a=v.stage.filter(r=>r.kind!=='projector'&&key(r.name)===key(t.name));if(a.length!==1||!a[0].path)throw Error('Target missing or ambiguous: '+t.name);if(a[0].kind!=='surface'||!a[0].path.toLowerCase().startsWith('objects/screen2/'))throw Error('Target requires Screen2: '+t.name);return a[0].path});
  const q=j.body;
  return {op:'projectorCreate0516',identity:v.identity,projectId:plan.projectId,objectId:q.id,name:j.name,pos:q.pos,aim:q.aim,throw:q.throw,shift:q.shift,roll:q.roll,resolution:q.resolution,targets}
 }
 async function buildStage(p,v,plan){
  const identity=v.identity.slice(),pending=[];if(project.smartSync080&&$('#repair054').checked)throw Error('Smart Sync: ремонт геометрии требует отдельной приёмки; отключи Repair existing mesh');
  for(const j of plan.objects){const o=project.objects.find(x=>x.id===j.body.id);if(o)try{checkStageType0517(o,v.stage)}catch(e){out({operation:'stage',status:'TYPE_CONFLICT',name:j.name,expected:j.kind,message:e.message});throw e}stageMatch(v,j)}
  for(const j of plan.objects.filter(j=>j.kind==='projector'&&(!stageMatch(v,j)||$('#pjSync058').checked&&!iceLocked0528(project.objects.find(o=>o.id===j.body.id))))){const o=project.objects.find(x=>x.id===j.body.id);const bad=pjTargets058(o).filter(t=>!projectionSurface0517(t));if(bad.length){out({operation:'stage',status:'INVALID_PROJECTOR_TARGET_TYPE',name:j.name,targets:bad.map(t=>t.name)});throw Error(j.name+' → '+bad.map(t=>t.name).join(', ')+': проектору нужна проекционная поверхность Screen2, не LED')}}
  for(const j of plan.objects){
   assertOpen();const exists=stageMatch(v,j);const local=project.objects.find(o=>o.id===j.body.id);if(exists&&iceLocked0528(local)){out({operation:'stage',status:'EXISTING',name:j.name,kind:j.kind,calibrationProtected:true});continue}if(exists&&(!j.mesh||!$('#repair054').checked)){out({operation:'stage',status:'EXISTING',name:j.name,kind:j.kind,meshAudit:j.mesh?'disabled':undefined,uvOrientation0520:j.body.uvExport0515||undefined});continue}
   if(j.kind==='projector'&&pending.length){out({operation:'stage',status:'DEFERRED',name:j.name,message:'Сначала зарегистрируй OBJ'});continue}
   $('#progress310').textContent='Stage: '+j.name;
   const check=await send(p,{op:'verifyRoot',identity});if(check.status!=='ROOT_OK')throw Error(rootFailure080(check));
   let result,request=null;
   try{
    if(j.kind==='projector'){
     request=projectorRequest0516(j,v,plan);
     out({operation:'projectorCreate0516',status:'REQUESTED',name:j.name,request});
     result=await send(p,request);
     if(result.status!=='CREATED')throw Error('Projector create: '+(result.phase||result.status)+' · '+(result.message||result.httpStatus||'see report'));
    }else result=j.mesh?await send(p,{op:'smartMesh',identity,object:j.body,repairExisting:$('#repair054').checked}):await legacy(p,'scene/build',{projectId:plan.projectId,object:j.body});
   }catch(e){
    out({operation:'stage',status:'STAGE_ERROR',name:j.name,kind:j.kind,message:e.message||String(e),request,result});
    try{const after=await checkedProbe(p,identity);out({operation:'stageErrorReadback0516',name:j.name,status:'READBACK',matches:after.stage.filter(o=>key(o.name)===key(j.name))})}catch(err){out({operation:'stageErrorReadback0516',name:j.name,status:'UNAVAILABLE',message:err.message})}
    throw Error('Stage: '+j.name+' · '+(e.message||String(e))+' — см. Save report')
   }
   if(j.mesh&&result?.mesh036&&result.status==='WAIT_REOPEN'){pending.push(j.name);out({operation:'stage',status:'WAIT_REOPEN',name:j.name,result});continue}
   if(j.mesh&&(!result?.mesh036||!['CREATED','UPDATED','SKIP_EXISTING'].includes(result.status))){out({operation:'stage',status:'STAGE_ERROR',name:j.name,result});throw Error('Stage / Mesh не завершён: '+j.name)}
   v=await checkedProbe(p,identity);
   if(!stageMatch(v,j)){out({operation:'stage',status:'STAGE_ERROR',name:j.name,result});throw Error('Объект не подтверждён в Stage: '+j.name)}
   out({operation:'stage',status:result?.status==='UPDATED'?'UPDATED':result?.status==='SKIP_EXISTING'?'EXISTING':'CREATED',name:j.name,kind:j.kind,result});
  }
  if(pending.length){out({status:'WAIT_REOPEN',operation:'stage',objects:pending,message:'OBJ отправлены. Переоткрой тот же проект Designer и повтори Build All. Уже созданные объекты сохраняются.'});return null}
  return checkedProbe(p,identity);
 }
 async function buildMappings(p,v){
  const jobs=[];
  for(const o of screens){assertOpen();
   const a=mediaAsset(o.contentMap?.[0]?.assetId||o.mediaId)||(o.type==='mask'||o.opacityMask022?{id:'mask',name:o.name,w:resolution(o)[0],h:resolution(o)[1]}:null);
   if(!a){if(o.contentMap?.length||o.mediaId)jobs.push({o,error:'Отсутствует назначенный файл'});continue}
   try{localTarget(v,o);jobs.push({o,a,q:plan(o,a,o.mediaFit||'native')})}catch(e){jobs.push({o,error:e.message})}
  }
  let issues=0;
  for(const j of jobs){assertOpen();if(j.error){issues++;out({operation:'mapping',status:'SKIPPED',screen:j.o.name,reason:j.error});continue}
   try{$('#progress310').textContent='Mapping: '+j.o.name;const result=await send(p,{op:'mapping2',identity:v.identity,...await masks(p,v,j.o,j.q)});out({operation:'mapping',screen:j.o.name,...result});if(!['CREATED','EXISTING'].includes(result.status))issues++}
   catch(e){issues++;out({operation:'mapping',status:'ERROR',screen:j.o.name,message:e.message})}
  }
  return issues;
 }


 function feedPlan050(){
  const cfg=project.server,items=[],problems=[],byId=new Map(project.objects.map(o=>[o.id,o]));
  const sizes={},overrides=feedRasters0534(cfg,$('#headSizes058').value.trim()),pack=packFeeds(overrides);
  const physicalSource=t=>{const o=byId.get(t.id);return !!o?.visible&&isFeedSource(o)};
  for(const t of pack.unplaced||[]){if(physicalSource(t))problems.push({name:t.name,reason:t.reason})}
  for(const output of pack.outs||[]){const active=output.items.filter(physicalSource);if(!active.length)continue;const dedicated=active.length===1&&active[0].dedicated;const native=dedicated?(active[0].rotation%2?[active[0].h,active[0].w]:[active[0].w,active[0].h]):[cfg.width,cfg.height];const size=overrides[output.i]||output.raster||native;sizes[output.i]=size;
   for(const t of active){const o=byId.get(t.id),rotation=t.rotation||0,[w,h]=rotation%2?[t.h,t.w]:[t.w,t.h];if(t.x<0||t.y<0||t.x+w>size[0]||t.y+h>size[1]||t.dedicated&&(t.x||t.y||w!==size[0]||h!==size[1]))problems.push({name:o.name,reason:'Выход '+(output.i+1)+': фрагмент не совпадает с растром '+size.join('×')});
    items.push({name:o.name,server:Math.floor(output.i/cfg.outputs)+1,output:output.i%cfg.outputs+1,head:output.i,headSize:size,full:[t.fullW,t.fullH],src:[t.sx,t.sy,t.w,t.h],dst:[t.x,t.y,w,h],rotation})
   }
  }
  return {serverCount:cfg.count,outputsPerServer:cfg.outputs,headResolution:[cfg.width,cfg.height],headSizes:sizes,tiles:items,problems}
 }
 function virtualFeedRequest080(v){
  const cfg=project.server,plan=feedPlan050();
  if(plan.problems.length)throw Error('Исправь раскладку Feeds: '+plan.problems.map(t=>t.name+' · '+t.reason).join('; '));
  const names=project.virtualServerNames080||[];
  const overrides=feedRasters0534(cfg,$('#headSizes058').value.trim());
  const servers=Array.from({length:cfg.count},(_,i)=>({
   name:names[i]||'Сервер '+(i+1),
   heads:Array.from({length:cfg.outputs},(_,j)=>{
    const k=i*cfg.outputs+j;return plan.headSizes[k]||overrides[k]||plan.headResolution
   }),tiles:[]
  }));
  const proof=smartState080(project);
  if(proof)assertSmartBindings080(project,v);
  const links=new Map(proof?.links.map(l=>[l.id,l])||[]),sources=new Map();
  const candidates=project.objects.filter(o=>o.visible&&isFeedSource(o));
  for(const t of plan.tiles){
   const local=candidates.filter(o=>smartName080(o.name)===smartName080(t.name));
   if(local.length!==1)throw Error('Неоднозначный источник: '+t.name);
   const o=local[0],link=links.get(o.id),kind=stageKind0517(o);
   const remote=v.stage.filter(r=>r.kind===kind&&(link?r.uid===link.uid&&r.path===link.path:smartName080(r.name)===smartName080(o.name)));
   if(remote.length!==1||!smartNear080(remote[0].resolution,t.full))throw Error('Сверь источник и растр в Designer: '+o.name);
   const r=remote[0];
   sources.set(o.id,{id:o.id,uid:r.uid,path:r.path,kind,full:t.full});
   servers[t.server-1].tiles.push({id:o.id,head:t.output-1,src:t.src,dst:t.dst,rotation:t.rotation,locked:false})
  }
  return {op:'virtualFeed080',identity:v.identity,projectId:projectID300(project),sources:[...sources.values()],servers}
 }
 function showVirtualReceipt080(preview,request){
  if(preview?.status!=='PREVIEW'||!sameIdentity(request.identity,preview.identity)||preview.jobs?.length!==request.servers.length)throw Error('Сверка виртуальных Feed Scene не подтверждена.');
  virtualReceipt080={key:virtualBoardKey080(feedPlan050()),result:preview};
  $('#panel0534').open=true;renderBoard0534()
 }
 function visibleReceipt080(remote,request){
  if(remote?.status!=='VISIBLE_PREVIEW'||!sameIdentity(request.identity,remote.identity)||!Array.isArray(remote.heads))throw Error('Designer не подтвердил видимые Heads');
  const jobs=[];let offset=0;
  for(const s of request.servers){
   const rows=remote.heads.slice(offset,offset+s.heads.length);offset+=s.heads.length;
   if(rows.length!==s.heads.length||rows.some((h,i)=>h.output!==i+1||!h.size||h.head<1))throw Error('Размер виртуальной группы изменился');
   jobs.push({path:remote.feed,uid:rows.every(h=>h.exists)?'visible':'',headIds:rows.map(h=>h.head),heads:rows.map(h=>h.size)});
  }
  if(offset!==remote.heads.length)throw Error('Неожиданные виртуальные Heads');
  return {...remote,status:'PREVIEW',jobs,visible:true}
 }
 async function syncVisibleVirtual080(p,reviewed){
  if(!$('#feeds050').checked)throw Error('Включи перенос раскладки Feeds');
  const owner=project,rev=revision,v=await probe(p);
  assertOpen();
  if(!sameIdentity(reviewed.identity,v.identity)||reviewed.host!==p.host||reviewed.port!==p.port)throw Error('Повтори проверку подключения и Stage');
  const request={...virtualFeedRequest080(v),op:'visibleVirtual080'};
  const r=await send(p,request);
  assertOpen();
  if(owner!==project||rev!==revision)throw Error('План изменился. Повтори проверку.');
  if(r.status==='VISIBLE_UNAVAILABLE'){out({operation:'visibleVirtualPreflight',...r});return false}
  showVirtualReceipt080(visibleReceipt080(r,request),request);
  out({operation:'visibleVirtualPreview',...r});
  if(r.heads.every(h=>h.exists)){say('Видимые Virtual Heads уже совпадают.','good');return true}
  const summary=r.heads.map(h=>h.server+' · Head '+h.head+' · '+h.size.join('×')+' · '+h.rects+' FeedRect').join('\n');
  if(!confirm('Добавить Virtual Heads рядом с GUI в '+v.identity[0]+'? Настройки физического сигнала не будут применяться.\n\n'+summary))return true;
  assertOpen();
  if(owner!==project||rev!==revision||JSON.stringify(request)!==JSON.stringify({...virtualFeedRequest080(v),op:'visibleVirtual080'}))throw Error('План изменился. Повтори проверку.');
  const result=await send(p,{...request,stamp:r.stamp});
  out({operation:'visibleVirtualWrite',...result});
  if(!['VISIBLE_CREATED','VISIBLE_EXISTING'].includes(result.status))throw Error(result.message||'Запись Virtual Heads остановлена');
  const after=await send(p,request);
  if(after.status!=='VISIBLE_PREVIEW'||!after.heads.every(h=>h.exists))throw Error('Не удалось подтвердить записанные Heads');
  out({operation:'visibleVirtualReadback',...after});
  if(owner===project&&rev===revision)showVirtualReceipt080(visibleReceipt080(after,request),request);
  return true
 }
 async function autoVirtualFeeds080(p,reviewed){
  if(!reviewed||reviewed.host!==p.host||reviewed.port!==p.port)throw Error('Повтори проверку подключения и Stage');
  const inv=await send(p,{op:'inventory058',identity:reviewed.identity});
  assertOpen();
  if(inv.status!=='OK'||!sameIdentity(inv.identity,reviewed.identity)||!Array.isArray(inv.machines))throw Error('Designer не подтвердил список машин. Повтори проверку.');
  inventoryCache0534=inv;
  const physical=inv.machines.filter(m=>m.physical?.status==='confirmed');
  if(physical.length){
   assertOpen();const plan=feedPlan050();
   let groups;
   try{groups=routes0534(inv,plan)}catch{}
   if(groups&&pref058.binding0534===feedBinding0534(inv,groups))return buildFeeds050(p,{identity:inv.identity},groups);
   if(plan.serverCount!==1||physical.length!==1||!plan.tiles.length||plan.tiles.some(t=>t.output!==1))throw Error('Есть физический выход. Сверь назначения во вкладке Feeds и выбери физический режим.');
   const m=physical[0];
   groups=feedRoutes0534(inv,plan,m.uid,'',false);
   $('#feedMap058').value=m.uid;$('#headMap0534').value='';
   return buildFeeds050(p,{identity:inv.identity},groups)
  }
  if(inv.machines.some(m=>['manual','missing','ambiguous','raster_mismatch'].includes(m.physical?.status)))
   throw Error('Designer обнаружил внешний дисплей, но привязка не подтверждена. Проверь растр и конфигурацию Output в Designer или явно выбери виртуальный режим.');
  if(!await syncVisibleVirtual080(p,reviewed))await syncVirtualFeeds080(p,reviewed)
 }
 async function syncVirtualFeeds080(p,reviewed){
  if(!$('#feeds050').checked)throw Error('Включи перенос раскладки Feeds');
  const owner=project,rev=revision,v=await probe(p);
  assertOpen();
  if(!reviewed||reviewed.host!==p.host||reviewed.port!==p.port||!sameIdentity(reviewed.identity,v.identity))throw Error('Повтори проверку подключения и Stage');
  const request=virtualFeedRequest080(v),preview=await send(p,request);
  assertOpen();
  if(owner!==project||rev!==revision||preview.status!=='PREVIEW'||!sameIdentity(v.identity,preview.identity))throw Error('Предпросмотр недействителен');
  showVirtualReceipt080(preview,request);
  out({operation:'virtualFeedPreview',...preview});
  const summary=preview.jobs.map(j=>(j.uid?'Совпадает':'Создать')+' · '+j.name+' · '+j.heads.map(h=>h.join('×')).join(', ')+' · '+j.rects+' FeedRect').join('\n');
  if(preview.jobs.every(j=>j.uid)){say('Виртуальные Feed Scene уже совпадают.','good');return}
  if(!confirm('Создать отдельные Feed Scene в '+v.identity[0]+'? Привязка к Machine не изменится.\n\n'+summary))return;
  assertOpen();
  if(owner!==project||rev!==revision||JSON.stringify(request)!==JSON.stringify(virtualFeedRequest080(v)))throw Error('План изменился. Повтори проверку.');
  const result=await send(p,{...request,stamp:preview.stamp});
  out({operation:'virtualFeedWrite',...result});
  if(!['CREATED','EXISTING'].includes(result.status))throw Error('Запись виртуальных Feeds остановлена ('+result.status+'). Проверь журнал.');
  const after=await send(p,request);
  if(after.status!=='PREVIEW'||after.protectedHash!==preview.protectedHash||after.jobs.some(j=>!j.uid))throw Error('Создание не подтверждено. Проверь журнал.');
  out({operation:'virtualFeedReadback',...after});
  if(owner===project&&rev===revision&&JSON.stringify(request)===JSON.stringify(virtualFeedRequest080(v)))showVirtualReceipt080(after,request);
 }
 async function buildFeeds050(p,v,autoGroups){
  assertOpen();const plan=feedPlan050();out({operation:'feedPlan',status:'PLANNED',...plan});
  if(!$('#feeds050').checked){out({operation:'physicalFeed',status:'NOT_REQUESTED',message:'Feed layout выключен'});return}
  const mode=autoGroups?'machines':$('#feedMode058').value;if(mode==='plan'){out({operation:'physicalFeed',status:'PLAN_ONLY',issues:plan.problems.length,message:'Только расчёт. Feed Scene не изменён'+(plan.problems.length?'; не размещено / ошибки: '+plan.problems.map(x=>x.name+': '+x.reason).join('; '):'')});return}
  if(plan.problems.length||plan.tiles.length>256||!plan.tiles.length){out({operation:'physicalFeed',status:'SKIPPED',message:'Неполная раскладка; исправь Feed workspace. Ничего не применено.'});return}
  const inv=await send(p,{op:'inventory058',identity:v.identity});out({operation:'feedInventory',...inv});if(inv.status!=='OK'||!sameIdentity(inv.identity,v.identity))throw Error('Feed inventory unavailable');
  let groups=[];
  if(mode==='machines'){
   const routed=autoGroups?feedRoutes0534(inv,plan,autoGroups.map(g=>g.machineUid).join(';'),autoGroups.flatMap((g,i)=>g.routes.map((h,k)=>(i+1)+'.'+(k+1)+'='+h)).join(';'),false):routes0534(inv,plan);
   if(autoGroups&&feedBinding0534(inv,autoGroups)!==feedBinding0534(inv,routed))throw Error('Выходы изменились после расчёта');
   if(!autoGroups&&pref058.binding0534!==feedBinding0534(inv,routed))throw Error('Сцена или выходы не подтверждены. Проверь и сохрани привязку Machine.');
   groups=routed.filter(g=>g.tiles.length);
  }else throw Error('Invalid Feed mode');
  const batch=crypto.randomUUID();
  const requests=groups.map(g=>({batch,verifiedHeads:g.feed.heads.map(h=>[h.name,h.resolution]),op:'feed058',deviceCheck:true,identity:v.identity,feedUid:g.feed.uid,feedPath:g.feed.path,machineUid:g.machineUid,units:$('#feedUnits050').value,headResolution:plan.headResolution,tiles:g.tiles,createHeads:false,sync:$('#sync050').checked}));
  const details=[],conflicts=[],writes=[];
  for(const [i,request] of requests.entries()){
   assertOpen();const g=groups[i],label=g.label,m=inv.machines.find(m=>m.uid===g.machineUid);
   const preview=await send(p,{...request,preview:true});
   out({operation:'physicalFeed',machine:label,...preview});
   if(preview.status!=='FEED_PREVIEW'||!preview.stamp||preview.diff?.length!==request.tiles.length){
    conflicts.push(label+' · '+feedError0534(preview));continue
   }
   request.previewStamp=preview.stamp;
   request.externalHeads=[...new Set(preview.diff.flatMap(d=>d.before?[d.before.head,d.head]:[d.head]))];
   const outputs=m?.physical?.outputs||[];
   if(preview.missingHeads.length||request.externalHeads.some(h=>h<1||h>31||!outputs.some(c=>c.head===h))){
    conflicts.push(label+' · есть неподтверждённый или управляющий выход');continue
   }
   for(const d of preview.diff){
    const output=outputs.find(c=>c.head===d.head),action={create:'добавить',update:'обновить',unchanged:'уже назначен'}[d.action];
    details.push(d.source+' → '+label+' / '+output.name+' · '+output.resolution.join('×')+' · '+action)
   }
   if(preview.diff.some(d=>d.action!=='unchanged'))writes.push(i)
  }
  assertOpen();
  inventoryCache0534=inv;renderBoard0534();
  $('#inventory0534').textContent=[...conflicts,...details].join('\n');
  $('#panel0534').open=true;$('#detail0534').open=true;
  if(conflicts.length)throw Error('Ничего не применено. '+conflicts.join(' / '));
  if(!writes.length){
   out({operation:'feedReadback',status:'OK',message:'Designer уже подтвердил назначения. '+details.join(' · ')});
   return
  }
  if(!confirm('Подтвердить физические назначения в '+v.identity[0]+'?\n\n'+details.join('\n')+'\n\nПроверь, что перечисленные Outputs подключены к проекторам. Изображение может измениться.')){
   out({operation:'physicalFeed',status:'SKIPPED',message:'Оператор отменил запись. '+details.join(' · ')});return
  }
  const b=await saveReportDisk('Feeds_before_058',{identity:v.identity,inventory:inv,plan,requests,details});
  out({operation:'physicalFeed',status:'BACKUP_SAVED',path:b.path});
  const applied=[];
  for(const i of writes){
   const request=requests[i],label=groups[i].label;
   try{
    assertOpen();const r=await send(p,{...request,externalVerified:true});out({operation:'physicalFeed',machine:label,...r});
    if(r.status!=='APPLIED'||r.created+r.updated+r.reused!==request.tiles.length)throw Error(r.status==='APPLIED'?'Нет подтверждения readback':feedError0534(r));
    applied.push(label)
   }catch(e){
    out({operation:'physicalFeed',status:'FEED_PARTIAL',applied,verify:label,notStarted:groups.slice(i+1).map(g=>g.label),backup:b.path});
    throw Error('Остановка на '+label+' · '+e.message)
   }
  }
  if(mode==='machines'){
   assertOpen();
   const fresh=await send(p,{op:'inventory058',identity:v.identity});
   if(fresh.status!=='OK'||!sameIdentity(fresh.identity,v.identity)){
    out({operation:'physicalFeed',status:'FEED_PARTIAL',applied,backup:b.path});
    throw Error('Запись завершена, не удалось повторно прочитать Feed Scene. Проверь Designer.')
   }
   for(const [i,request] of requests.entries()){
    const check=await send(p,{...request,preview:true});
    if(check.status!=='FEED_PREVIEW'||check.diff?.length!==request.tiles.length||check.diff.some(d=>d.action!=='unchanged'))throw Error('Раскладка '+groups[i].label+' не подтверждена при повторном чтении.');
   }
   inventoryCache0534=fresh;renderBoard0534();
   out({operation:'feedReadback',status:'OK',message:'Designer подтвердил назначения. '+details.join(' · '),inventory:fresh})
  }
 }
 async function syncTargets058(p,v){
  if(!$('#pjSync058').checked)return;
  const inv=await send(p,{op:'projectorAudit051',identity:v.identity});if(inv.status!=='OK'||!sameIdentity(inv.identity,v.identity))throw Error('Projector audit unavailable');const jobs=[];
  for(const o of project.objects.filter(x=>x.type==='projector'&&x.visible)){
   if(iceLocked0528(o)){out({operation:'projectorTargets',status:'PRESERVED',projector:o.name,message:'Ice Calibration Lock'});continue}
   if(!Array.isArray(o.targetIds058))continue;const targets=pjTargets058(o);if(!targets.length||targets.length!==o.targetIds058.length||targets.some(t=>!t.visible)){out({operation:'projectorTargets',status:'SKIPPED',projector:o.name,message:'Цели удалены или скрыты; проверь Inspector'});continue}
   const a=inv.projectors.filter(r=>key(r.name)===key(o.name)&&!r.error);if(a.length!==1)throw Error('Projector missing/ambiguous '+o.name);
   const r=a[0];if(r.calibrationProtected){out({operation:'projectorTargets',status:'PRESERVED',projector:o.name,message:'Live QuickCal protected'});continue}const paths=targets.map(t=>{const s=v.stage.filter(x=>x.kind!=='projector'&&key(x.name)===key(t.name));if(s.length!==1)throw Error('Screen missing/ambiguous '+t.name);if(s[0].kind!=='surface'||!s[0].path?.toLowerCase().startsWith('objects/screen2/'))throw Error('Target requires Screen2: '+t.name);return s[0].path});
   if(JSON.stringify(r.screens.map(x=>x.toLowerCase()).sort())===JSON.stringify(paths.map(x=>x.toLowerCase()).sort())){out({operation:'projectorTargets',status:'EXISTING',projector:o.name,screens:r.screens});continue}
   jobs.push({o,r,paths});
  }
  if(!jobs.length)return;if(!confirm('Обновить список поверхностей проекторов?\n'+jobs.map(j=>j.o.name+' → '+pjTargets058(j.o).map(t=>t.name).join(', ')).join('\n')+'\nКоординаты/оптика не меняются. Проверь Warp и Blend после изменения целей.')){out({operation:'projectorTargets',status:'SKIPPED',message:'Target change declined'});return}
  const b=await saveReportDisk('Projector_targets_before_058',{identity:v.identity,jobs:jobs.map(j=>({projector:j.o.name,before:j.r,desired:j.paths}))});out({operation:'projectorTargets',status:'BACKUP_SAVED',path:b.path});
  for(const j of jobs){assertOpen();const r=await send(p,{op:'projectorTargets058',identity:v.identity,path:j.r.path,uid:j.r.uid,old:j.r.screens,desired:j.paths});out({operation:'projectorTargets',projector:j.o.name,...r});if(!['APPLIED','EXISTING'].includes(r.status))throw Error('Target change stopped: '+j.o.name)}
 }
 async function buildBlend050(p,v){
  if(!$('#blend050').checked){out({operation:'blend',status:'NOT_REQUESTED',message:'Dynamic Blend preserved; opt-in disabled'});return}if(!project.autoBlend019?.ids?.length)return;
  assertOpen();const group=project.autoBlend019;
  const names=project.objects.filter(o=>o.visible&&o.type==='projector'&&group.ids.includes(o.id)).map(o=>o.name);
  if(!names.length)return;
  if(project.objects.some(o=>names.includes(o.name)&&iceLocked0528(o))){out({operation:'blend',status:'PRESERVED',message:'Ice Calibration Lock: use Ice Calibration Studio for Dynamic Blend'});return}
  const audit=await send(p,{op:'projectorAudit051',identity:v.identity});if(audit.status!=='OK'||!sameIdentity(audit.identity,v.identity)||names.some(n=>{const a=audit.projectors?.filter(r=>key(r.name)===key(n));return a?.length!==1||a[0].error||a[0].calibrationProtected!==false})){out({operation:'blend',status:'PRESERVED',message:'Live QuickCal protected or audit unavailable; use Ice Calibration Studio'});return}
  $('#progress310').textContent='Dynamic Blend…';
  const setting=id=>{const x=$(id).value.trim();if(!x)return null;const n=Number(x);if(!Number.isFinite(n)||n<.1||n>5)throw Error('Gamma / curve power must be 0.1–5');return n};
  const r=await send(p,{op:'blend050',identity:v.identity,names,enabled:true,gamma:setting('#gamma050'),power:setting('#power050')});out({operation:'blend',...r});
  if(r.status!=='APPLIED')out({operation:'blend',status:'SKIPPED',message:'Dynamic Blend не подтверждён.'})
 }
 async function syncScreens050(p,v){
  if(!$('#screenPose0522').checked){out({operation:'sync',status:'NOT_REQUESTED',message:'Screen / OBJ pose preserved'});return}
  assertOpen();const protect=await send(p,{op:'projectorAudit051',identity:v.identity});if(protect.status!=='OK'||!sameIdentity(protect.identity,v.identity)||!Array.isArray(protect.projectors)||protect.projectors.some(r=>r.error)){out({operation:'sync',status:'SKIPPED',message:'Cannot establish QuickCal protection; screen poses preserved'});return}
  const protectedPaths=new Set(protect.projectors.filter(r=>r.calibrationProtected).flatMap(r=>(r.screens||[]).map(x=>x.toLowerCase())));
  const inv=await send(p,{op:'syncProbe050'});
  if(inv.status!=='OK'||!sameIdentity(inv.identity,v.identity)){out({operation:'sync',status:'SKIPPED',message:'Sync inventory unavailable',result:inv});return}
  const near=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<.0001);
  for(const o of screens){
   assertOpen();if(iceLocked0528(o)){out({operation:'sync',status:'PRESERVED',screen:o.name,message:'Ice Calibration Lock'});continue}const a=inv.stage.filter(r=>key(r.name)===key(o.name)&&r.kind!=='projector');
   if(a.length!==1){out({operation:'sync',status:'SKIPPED',screen:o.name,message:'Screen missing or ambiguous'});continue}const r=a[0];
   if(protectedPaths.has(String(r.path).toLowerCase())){out({operation:'sync',status:'PRESERVED',screen:o.name,message:'Target of QuickCal-protected projector'});continue}
   if(iceDesign0531(o)){
    const a=project.ice0528,payload={op:'icePose0531',identity:v.identity,surfaceUid:r.uid,surfacePath:r.path,position:o.pos,rotation:iceRotation0531(o),resolution:resolution(o),points:iceRefNames0528(a,o)};
    iceCurrent0528();const pre=await send(p,{...payload,preview:true});out({operation:'icePose0531',screen:o.name,...pre});
    if(pre.status==='EXISTING')continue;if(pre.status!=='POSE_PREVIEW')throw Error('Ice pose verification stopped: '+JSON.stringify(pre));
    if(!confirm('Исправить ориентацию '+o.name+' в Designer? Сначала будет проверена каждая вершина. Существующие Reference Points и калибровка защищены.'))throw Error('Ice orientation correction declined');
    const result=await send(p,{...payload,preview:false});out({operation:'icePose0531',screen:o.name,...result});if(!['APPLIED','EXISTING'].includes(result.status))throw Error('Ice orientation correction stopped: '+JSON.stringify(result));continue
   }
   if(near(r.position,o.pos)&&near(r.rotation,o.rot)){out({operation:'sync',status:'EXISTING',screen:o.name,position:r.position,rotation:r.rotation});continue}
   if(!r.position||!r.rotation||r.parent||!near(r.resolution,resolution(o))){out({operation:'sync',status:'SKIPPED',screen:o.name,message:'Transform cannot be safely updated'});continue}
   const value=await send(p,{op:'syncPose050',identity:v.identity,uid:r.uid,path:r.path,kind:r.kind,oldPosition:r.position,oldRotation:r.rotation,position:o.pos,rotation:o.rot,resolution:resolution(o)});
   out({operation:'sync',screen:o.name,...value});
   if(!['APPLIED','EXISTING'].includes(value.status))out({operation:'sync',status:'SKIPPED',screen:o.name})
  }

 }
 function projectorReadback0522(a,b){
  const near=(x,y)=>Array.isArray(x)&&Array.isArray(y)&&x.length===y.length&&x.every((n,i)=>Number.isFinite(n)&&Number.isFinite(y[i])&&Math.abs(n-y[i])<.0001);
  const dir=(p,t)=>{if(!Array.isArray(p)||!Array.isArray(t)||p.length!==3||t.length!==3)return null;const d=t.map((n,i)=>n-p[i]),l=Math.hypot(...d);return Number.isFinite(l)&&l>.000001?d.map(n=>n/l):null};
  return !!a&&!!b&&near(a.position,b.position)&&near(dir(a.position,a.aim),dir(b.position,b.aim))&&Number.isFinite(a.throw)&&Number.isFinite(b.throw)&&Math.abs(a.throw-b.throw)<.0001&&near(a.shift,b.shift)&&Number.isFinite(a.rotation?.[2])&&Number.isFinite(b.roll)&&Math.abs(((a.rotation[2]-b.roll)%360+540)%360-180)<.001
 }
 function projectorDesired0522(o,r,full){
  return {position:o.pos.slice(),aim:o.aim.slice(),throw:full?o.throw:r.throw,shift:full?[(o.shiftX||0)/100,(o.shiftY||0)/100]:r.shift.slice(),roll:full?(o.roll||0):r.rotation[2]}
 }
 async function syncProjectors051(p,v){
  const desiredByName=new Map(),full=$('#calibration051').checked;
  if(!$('#projectorPose0522').checked&&!full){out({operation:'calibration',status:'NOT_REQUESTED',message:'Projector pose/optics preserved'});return desiredByName}
  assertOpen();
  const inv=await send(p,{op:'projectorAudit051',identity:v.identity});
  if(inv.status!=='OK'||!sameIdentity(inv.identity,v.identity)){out({operation:'calibration',status:'SKIPPED',message:'Projector audit unavailable',result:inv});return desiredByName}
  const objects=project.objects.filter(o=>o.visible&&o.type==='projector');
  const near=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<.0001);
  const jobs=[];
  for(const o of objects){
   if(iceLocked0528(o)){out({operation:'calibration',status:'PRESERVED',projector:o.name,message:'Ice Calibration Lock'});continue}
   const candidates=(inv.projectors||[]).filter(r=>key(r.name)===key(o.name));
   if(candidates.length!==1||candidates[0].error){out({operation:'calibration',status:'SKIPPED',projector:o.name,message:'Projector missing or ambiguous'});continue}
   const r=candidates[0];
   if(r.calibrationProtected){out({operation:'calibration',status:'PRESERVED',projector:o.name,message:'Live QuickCal protected'});continue}
   if(!r.uid||!r.path||!Array.isArray(r.shift)||!Array.isArray(r.rotation)||!near(r.resolution,resolution(o))){out({operation:'calibration',status:'SKIPPED',projector:o.name,message:'Projector raster or audit data differs'});continue}
   const desired=projectorDesired0522(o,r,full);
   if(projectorReadback0522(r,desired)){desiredByName.set(key(o.name),desired);out({operation:'calibration',status:'EXISTING',projector:o.name,uid:r.uid,desired,after:r,mode:full?'full':'pose'});continue}
   jobs.push({o,r,desired})
  }
  if(jobs.length){
   const snapshot={operation:'calibration',mode:full?'full':'pose',identity:v.identity,projectors:jobs.map(j=>({name:j.o.name,before:j.r,desired:j.desired}))};
   const saved=await saveReportDisk('Calibration_before_'+appVersion,snapshot);
   out({operation:'calibration',status:'BACKUP_SAVED',path:saved.path,count:jobs.length,mode:snapshot.mode})
  }
  for(const j of jobs){
   assertOpen();$('#progress310').textContent='Projector sync: '+j.o.name;
   const r=await send(p,{op:'projector051',identity:v.identity,path:j.r.path,uid:j.r.uid,old:j.r,desired:j.desired,resolution:resolution(j.o)});
   out({operation:'calibration',projector:j.o.name,uid:j.r.uid,desired:j.desired,mode:full?'full':'pose',...r});
   if(r.status==='CALIBRATION_ROLLBACK_FAILED')throw Error('Критическая ошибка отката калибровки. Проверь '+j.o.name+' в Designer; перенос остановлен.');
   if(!['APPLIED','EXISTING'].includes(r.status)){out({operation:'calibration',status:'SKIPPED',projector:j.o.name,message:'Изменение не подтверждено; проверь отчёт'});continue}
   if(!projectorReadback0522(r.after,j.desired)){out({operation:'calibration',status:'STAGE_ERROR',projector:j.o.name,message:'Readback mismatch',desired:j.desired,actual:r.after});throw Error('Projector sync readback failed: '+j.o.name)}
   desiredByName.set(key(j.o.name),j.desired)
  }
  return desiredByName
 }
 async function tracks050(p,v,selected){
  // A single Timeline must behave exactly like the explicit current-Track transfer.
  // Never create a hidden second Track for the common one-Timeline workflow.
  if(ts.length===1||!$('#tracks050').checked){
   const tl=ts.length===1?ts[0]:selected;
   if(!tl?.clips?.length)return [];
   if(!v.timeline?.uid||!v.timeline?.path)throw Error('Открой нужный Track в Designer');
   return [{tl,track:null,create:false}];
  }
  const result=await send(p,{op:'inventory050',identity:v.identity});
  if(result.status!=='OK'||!sameIdentity(result.identity,v.identity)){out({operation:'tracks',status:'SKIPPED',result});return []}
  if(ts.length>100)throw Error('Слишком много Timeline (до 100 за перенос)');
  const jobs=[],used=new Set(),names=new Set();
  for(const tl of ts){
   const n=String(tl.name||'').trim();
   if(!/^[A-Za-z0-9][A-Za-z0-9_. -]{0,69}$/.test(n)||/[. ]$/.test(n)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(n)){
    out({operation:'tracks',status:'SKIPPED',timeline:tl.name,message:'Имя Track должно быть допустимым латинским именем файла'});continue
   }
   if(names.has(n.toLowerCase()))throw Error('Повтор имени Timeline: '+n);
   names.add(n.toLowerCase());
   const seconds=Math.max(.1,Number(tl.length)||0,...(tl.clips||[]).map(c=>Number(c.start)+Number(c.duration)));
   if(!Number.isFinite(seconds)||seconds>86400){out({operation:'tracks',status:'SKIPPED',timeline:n,message:'Длина Track вне диапазона'});continue}
   const matches=(result.tracks||[]).filter(t=>String(t.name).toLowerCase()===n.toLowerCase());
   if(matches.length>1||matches.length===1&&used.has(matches[0].uid)){out({operation:'tracks',status:'SKIPPED',timeline:n,message:'Неоднозначный Track'});continue}
   if(matches.length===1){
    const t=matches[0];used.add(t.uid);
    if(!Number.isFinite(t.seconds)||t.seconds+.001<seconds){out({operation:'tracks',status:'SKIPPED',timeline:n,message:'Существующий Track короче Timeline. Удлини вручную; ничего не изменено'});continue}
    jobs.push({tl,track:t,create:false,seconds});
   }else if($('#newTracks051').checked){jobs.push({tl,track:null,create:true,seconds})}
   else out({operation:'tracks',status:'SKIPPED',timeline:n,message:'Track отсутствует; включи Create missing Tracks'})
  }
  return jobs
 }
 async function createTrack051(p,v,j){
  assertOpen();$('#progress310').textContent='Track: '+j.tl.name;
  const r=await send(p,{op:'trackCreate051',identity:v.identity,trackName:j.tl.name.trim(),seconds:j.seconds});
  out({operation:'track',timeline:j.tl.name,...r});
  if(!['CREATED','EXISTING'].includes(r.status)||!r.track?.uid||!r.track?.path){
   out({operation:'track',status:'SKIPPED',timeline:j.tl.name,message:'Track не подтверждён'});return null
  }
  return r.track
 }

 $('#mode057').hyProbe=guard(async()=>{
      const p=params(),v=$('#mode057').value==='feeds'?await probe(p):await ready(p);
      if(!v.identity?.[0])throw Error('Не удалось проверить сцену');
      $('#mode057').dispatchEvent(new CustomEvent('hyIdentity',{detail:{identity:v.identity.slice(),host:p.host,port:p.port}}))
    });
    $('#all312').onclick=guard(async()=>{
  const from=log.length,p=params(),tl=ts.find(t=>t.id===$('#tl310').value),mode=$('#mode057').value,doStage=mode==='all'||mode==='stage',doTimeline=mode==='all'||mode==='timeline',stage=doStage?stagePlan312():{objects:[],unsupported:[]};
  if(stage.unsupported.length){out({status:'PREFLIGHT_ERROR',message:'Неподдерживаемые объекты Stage',objects:stage.unsupported});return}
  if(mode==='feeds'&&$('#feedMode058').value==='auto'){await autoVirtualFeeds080(p,$('#mode057').hyReviewed);return}
  if(mode==='feeds'&&$('#feedMode058').value==='detached'){await syncVirtualFeeds080(p,$('#mode057').hyReviewed);return}
  if(mode==='feeds'&&$('#feedMode058').value==='plan'){
   renderBoard0534();$('#panel0534').open=true;await buildFeeds050(p,null);return
  }
  const reviewed=$('#mode057').hyReviewed;
  if(mode==='feeds'){
   const v=await probe(p);
   if(!reviewed||reviewed.host!==p.host||reviewed.port!==p.port||!sameIdentity(reviewed.identity,v.identity))throw Error('Повтори проверку подключения и Stage');
   await buildFeeds050(p,v);return
  }
  $('#feedMode058').value='plan';
  let v=await ready(p);
  if(reviewed&&(reviewed.host!==p.host||reviewed.port!==p.port||!sameIdentity(reviewed.identity,v.identity)))throw Error('Проект или Stage изменился. Повтори проверку.');
  const identity=v.identity.slice(),trackUid=v.timeline?.uid;const trackJobs=doTimeline?await tracks050(p,v,tl):[];if(trackJobs.some(j=>!j.track&&!j.create)&&!trackUid)throw Error('Открой нужный Track в Designer');
  const root=await send(p,{op:'verifyRoot',identity});if(root.status!=='ROOT_OK'){out(root);throw Error(rootFailure080(root))}
  if(!confirm('Build / Sync ['+mode+'] → Solo-проект '+v.identity[0]+'\n'+stage.objects.length+' объектов Stage; '+screens.length+' экранов; '+trackJobs.reduce((n,j)=>n+j.tl.clips.length,0)+' клипов в '+trackJobs.length+' Timeline; новых Track: '+trackJobs.filter(j=>j.create).length+'.\n'+trackJobs.map(j=>j.tl.name+' → '+(j.create?'новый Track '+j.tl.name:j.track?.path||v.timeline?.path)).join('\n')+'\n'+p.root+'\nFeed layout: '+($('#feeds050').checked?'да':'нет')+'; режим Feeds: '+($('#feedMode058').value==='plan'?'виртуальный':'физический')+'; исправление ранее импортированных OBJ: '+($('#repair054').checked?'да, только подтверждённые':'нет')+'; изменение совпадающих позиций: '+($('#screenPose0522').checked?'да':'нет')+'.\nПроекторы: '+($('#calibration051').checked?'ЗАМЕНИТЬ наведение, оптику и roll':$('#projectorPose0522').checked?'ЗАМЕНИТЬ position / aim; сохранить оптику и roll':'сохранить настройки Designer')+' (с отчётом до изменения)'+'.\nФизическая раскладка может изменить изображение на дисплеях. Продолжить?'))return;
  out({status:'BUILD_STARTED',mode,identity,root:root.root,objects:stage.objects.length,timeline:tl?.name||null,hotfix:'0528',iceCalibrationLocked:!!project.ice0528?.locked,screenPoseRequested:doStage&&$('#screenPose0522').checked,projectorPoseRequested:doStage&&($('#projectorPose0522').checked||$('#calibration051').checked),fullCalibrationRequested:doStage&&$('#calibration051').checked,dynamicBlendRequested:mode==='all'&&$('#blend050').checked});
  let projectorBaseline=null,projectorDesired=null;
  if(doStage){
   const beforeStage=await auditProjectors057P(p,v,stage,'beforeStage',null,false);
   v=await buildStage(p,v,stage);if(!v){const entries=log.slice(from);out({status:'BUILD_PARTIAL',mode,resumeRequired:true,stage:entries.filter(x=>x.operation==='stage'&&['CREATED','UPDATED','EXISTING'].includes(x.status)).length,stageExpected:stage.objects.length,mappings:0,clips:0,message:'OBJ отправлены. Сохрани и переоткрой тот же проект Designer, затем повтори Build / Sync. Mapping, Timeline и Feeds ещё не выполнялись.'});return}
   projectorBaseline=await auditProjectors057P(p,v,stage,'afterStage',beforeStage);
  }
  const audit057P=async phase=>{if(doStage){v=await checkedProbe(p,identity);await auditProjectors057P(p,v,stage,phase,projectorBaseline,true,projectorDesired)}};
  const phases=mode==='all'?[['sync',syncScreens050],['physicalFeed',buildFeeds050],['blend',buildBlend050]]:mode==='stage'?[['sync',syncScreens050]]:mode==='feeds'?[['physicalFeed',buildFeeds050]]:[];
  for(const [operation,fn] of phases){
   assertOpen();try{await fn(p,v)}catch(e){out({operation,status:'SKIPPED',message:e.message||String(e)})}
   v=await checkedProbe(p,identity);await audit057P('after_'+operation)
  }
  if(doStage){projectorDesired=await syncProjectors051(p,v);await audit057P('after_calibration');}
  if(doStage){await syncTargets058(p,v);v=await checkedProbe(p,identity);}
  let issues=0;
  if(mode==='all'||mode==='mapping'){issues+=await buildMappings(p,v);await audit057P('after_mapping');}
  if(mode==='media'){const ids=new Set([...screens.flatMap(o=>[o.mediaId,...(o.contentMap||[]).map(r=>r.assetId)]),...ts.flatMap(t=>(t.clips||[]).map(c=>c.assetId))].filter(Boolean));for(const id of ids){assertOpen();try{const a=mediaAsset(id);if(!a)throw Error('Missing media '+id);const resource=await media(p,v,a);out({operation:'media',status:'READY',name:a.name,resource})}catch(e){issues++;out({operation:'media',status:'ERROR',message:e.message})}}}
  v=await checkedProbe(p,identity);
  for(const j of trackJobs){assertOpen();v=await checkedProbe(p,identity);
   if(j.create){try{j.track=await createTrack051(p,v,j)}catch(e){out({operation:'track',status:'SKIPPED',timeline:j.tl.name,message:e.message});continue}if(!j.track)continue}
   if(!j.track&&v.timeline?.uid!==trackUid)throw Error('Активный Track изменился; перенос остановлен');
   if(j.tl.clips?.length){await buildTimeline(p,v,j.tl,j.track);await audit057P('after_timeline:'+j.tl.name)}
  }
  await audit057P('final');
  const entries=log.slice(from),fail=entries.some(x=>['SKIPPED','ERROR','DESIGNER_ERROR','STAGE_ERROR','MEDIA_NOT_READY','TIMING_CONFLICT','LAYER_CONFLICT','NAME_EXISTS','WAIT_REOPEN','DEFERRED','EMPTY','TRACK_PARTIAL','CALIBRATION_RESTORED','CALIBRATION_ROLLBACK_FAILED','CONNECTION_ERROR','TIMELINE_RESTORED','TIMELINE_ROLLBACK_FAILED','FEED_PARTIAL'].includes(x.status)||x.issues>0);
  out({status:fail||issues?'BUILD_PARTIAL':'BUILD_FINISHED',mode,feedStatus:entries.filter(x=>x.operation==='physicalFeed').slice(-1)[0]?.status||'NOT_REQUESTED',stage:entries.filter(x=>x.operation==='stage'&&['CREATED','UPDATED','EXISTING'].includes(x.status)).length,mappings:entries.filter(x=>x.operation==='mapping'&&['CREATED','EXISTING'].includes(x.status)).length,clips:entries.filter(x=>x.layer&&['CREATED','UPDATED','EXISTING'].includes(x.status)).length,tracks:entries.filter(x=>x.status==='TRACK_TARGET').map(x=>({timeline:x.timeline,track:x.track,active:x.active})),message:(fail||issues?'Есть незавершённые операции; см. Save report':'Выбранные операции завершены')+(entries.some(x=>x.operation==='physicalFeed'&&x.status==='PLAN_ONLY')?'; Feeds только рассчитаны, не применены':'')+(entries.some(x=>x.status==='TRACK_TARGET'&&!x.active)?'; открой указанный в отчёте Track в Designer':'; проверь изображение в открытом Track Designer')});
 });

 $('#timeline310').onclick=()=>{if(busy)return;$('#mode057').value='timeline';saveMode058();$('#all312').click()};
}
// Put the new entry next to the old Timeline button, not at the hidden end of the global toolbar.
const observer=new MutationObserver(()=>{
 const old=$('#timeline037');if(old&&!$('#open310')){const b=document.createElement('button');b.id='open310';b.className='primary';b.textContent='Build All / Mapping / Timeline';b.onclick=()=>{$('#modal').close();open0310()};old.after(b)}
 const stage=$('#meshBuild034');if(stage&&!$('#openAll312')){const b=document.createElement('button');b.id='openAll312';b.className='primary';b.textContent='Build All in Disguise';b.onclick=()=>{const p={host:$('#d3Host')?.value.trim(),port:Number($('#d3Port')?.value),root:$('#meshRoot036')?.value.trim()};$('#modal').close();open0310(p)};stage.before(b);stage.textContent='Stage / Mesh only';stage.classList.remove('primary')}
 const menu=$('#showOpen037');if(menu&&!$('#openMenu312')){const b=document.createElement('button');b.id='openMenu312';b.className='primary';b.textContent='Build All in Disguise';b.onclick=()=>{const p={host:$('#d3Host')?.value.trim(),port:Number($('#d3Port')?.value),root:$('#meshRoot036')?.value.trim()};$('#modal').close();open0310(p)};menu.before(b)}
});
observer.observe($('#modalBody'),{childList:true,subtree:true});
if(mainBuild&&advancedBuild)mainBuild.onclick=()=>open0310();
document.title='D3 Project Builder '+appVersion;
const versionLabel=$('header .brand small');if(versionLabel)versionLabel.textContent=appVersion;
const legacyUpdates=$$('.global-tools button').filter(b=>/^(Legacy Updates|GitHub Updates|Updates(?:\s*•.*)?)$/i.test(b.textContent.trim()));
const updateButton=legacyUpdates.find(b=>b.textContent.trim()==='GitHub Updates')||legacyUpdates[0]||document.createElement('button');
for(const b of legacyUpdates)if(b!==updateButton)b.remove();
updateButton.type='button';updateButton.textContent='GitHub Updates';updateButton.title='D3 Project Builder '+appVersion;updateButton.onclick=()=>{open0310();$('#update311')?.click()};if(!updateButton.isConnected)$('.global-tools')?.append(updateButton);


 // Compact desktop UI: preserve original controls and event handlers in-place where needed.
 function compact050(){
  const css=document.createElement('style');css.textContent=
  '.d3pbCloseBar050{position:sticky;top:0;z-index:20;display:flex;justify-content:flex-end;height:0;pointer-events:none}.d3pbClose050{pointer-events:auto;min-width:28px;min-height:28px;padding:0 6px;font-size:20px;line-height:24px;border:1px solid #49515a;background:#262b31;color:#f0f3f5;border-radius:4px}dialog>h2,dialog>#modalTitle{padding-right:34px}.d3pbHidden050{display:none!important}.compactMore050{position:relative}.compactMore050>summary{cursor:pointer;list-style:none;padding:6px 9px;border:1px solid #46515b;border-radius:4px}.compactMore050>.utility-list025{display:flex;flex-direction:column;position:absolute;right:0;top:100%;z-index:120;min-width:180px;padding:6px;background:#292d33;border:1px solid #4d555e;box-shadow:0 10px 24px #0008}.compactMore050:not([open])>.utility-list025{display:none}.compactMore050 button{width:100%;text-align:left}#connect050>summary,#panel0534>summary,#advanced050>summary,#log050>summary{cursor:pointer;padding:7px 0;font-weight:600}#all312{min-height:42px}.menu024 .drop024{max-height:70vh;overflow:auto}';
  document.head.append(css);
  function closeButton(d){
   if(d.querySelector(':scope > .d3pbCloseBar050'))return;
   const bar=document.createElement('div'),b=document.createElement('button');bar.className='d3pbCloseBar050';b.type='button';b.className='d3pbClose050';b.textContent='×';b.title='Закрыть';b.setAttribute('aria-label','Закрыть окно');
   b.onclick=()=>{if(d.id==='modal'&&busy){say('Операция ещё выполняется. Закрой окно после завершения запроса.','warn');return}if(d===home300&&homeBusy300)return;if(d.open)d.close()};
   bar.append(b);d.prepend(bar)
  }
  $$('dialog').forEach(closeButton);
  new MutationObserver(records=>{for(const r of records)for(const e of r.addedNodes){if(e.nodeType!==1)continue;if(e.matches('dialog'))closeButton(e);e.querySelectorAll('dialog').forEach(closeButton)}}).observe(document.body,{childList:true,subtree:true});
  const bar=$('.global-tools'),menus=$('.menu024');
  const more=document.createElement('details');more.className='compactMore050';const summary=document.createElement('summary');summary.textContent='More';const panel=document.createElement('div');panel.className='utility-list025';more.append(summary,panel);
  if(bar){
   for(const el of [...bar.children]){
    if(el===mainBuild||el.tagName==='BUTTON'&&el.textContent.trim()==='Projects')continue;
    panel.append(el)
   }
   bar.append(more);
   panel.addEventListener('click',e=>{if(e.target.closest('button'))more.open=false})
  }
  if(mainBuild){mainBuild.textContent='Build / Sync';mainBuild.classList.add('primary');mainBuild.onclick=()=>{if(!busy)open0310()}}
  function addMenu(label,items){
   if(!menus)return null;
   const d=document.createElement('details'),sum=document.createElement('summary'),p=document.createElement('div');sum.textContent=label;p.className='drop024';d.append(sum,p);menus.append(d);
   for(const [name,fn] of items){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>{d.open=false;fn()};p.append(b)}
   d.addEventListener('toggle',()=>{if(d.open)for(const other of menus.children)if(other!==d)other.open=false});
   return {d,p}
  }
  const stageTools=$('.stage-actions');
  if(stageTools){
   const commands=['batchPJ','optimizePJ','fillPJ019','blendPJ019','importPNG','importOBJ'].map(id=>$('#'+id)).filter(Boolean);
   addMenu('Projection tools',commands.map(b=>[b.textContent.trim(),()=>{if(tab!=='stage')switchTab('stage');b.click()}]));
   for(const b of commands)b.classList.add('d3pbHidden050');
   for(const g of stageTools.querySelectorAll('.command-group'))if(![...g.querySelectorAll('button,select')].some(b=>!b.classList.contains('d3pbHidden050')))g.classList.add('d3pbHidden050')
  }
  const cameraActions=$$('.viewbar button').filter(b=>b.hasAttribute('data-view')||['fit','cameraSave','cameraDelete','cleanPreview'].includes(b.id)||/^(Perspective|4 Views)$/i.test(b.textContent.trim()));
  const cameraMenu050=addMenu('Camera',cameraActions.map(b=>[b.title&&b.id==='cleanPreview'?'Clean preview':b.textContent.trim(),()=>{if(tab!=='stage')switchTab('stage');b.click()}]));
  if(cameraMenu050){
   const select=$('#cameraSelect');
   if(select){const proxy=document.createElement('select');proxy.setAttribute('aria-label','Saved camera');cameraMenu050.p.append(proxy);cameraMenu050.d.addEventListener('toggle',()=>{if(cameraMenu050.d.open){proxy.innerHTML=select.innerHTML;proxy.value=select.value}});proxy.onchange=()=>{if(tab!=='stage')switchTab('stage');select.value=proxy.value;select.dispatchEvent(new Event('change',{bubbles:true}));cameraMenu050.d.open=false};select.classList.add('d3pbHidden050')}
   for(const b of cameraActions)b.classList.add('d3pbHidden050');
   const group=$('.viewbar .view-select');if(group&&[...group.children].every(e=>e.classList.contains('d3pbHidden050')))group.classList.add('d3pbHidden050')
  }
  // Existing menus remain available; move seldom-used workspaces off the primary tab strip.
  for(const b of $$('[data-tab]'))if(['layers','calibration','check'].includes(b.dataset.tab))b.classList.add('d3pbHidden050');
  addMenu('Disguise',[['Build / Sync',()=>{if(!busy)open0310()}],['GitHub Updates',()=>{if(!busy){open0310();$('#advanced050').open=true;$('#update311').click()}}],['Projects folder',()=>showFolder('projects')],['Reports folder',()=>showFolder('reports')]]);
  document.addEventListener('pointerdown',e=>{if(!more.contains(e.target))more.open=false});
 }

 // 0.5.2 — numeric wheel, sequential object names, automatic opacity masks.
 function wheelValue052(value,step,min,max,integer,notches){
  let n=Number(value);if(!Number.isFinite(n)||String(value).trim()==='')return null;
  let v=n+step*notches;if(integer)v=Math.round(v);
  v=Math.min(max,Math.max(min,v));
  // Avoid binary-float artifacts without reducing a manually entered fine coordinate.
  return Number(v.toPrecision(14))
 }
 function nextCopy052(original,used){
  const m=String(original).match(/^(.*?)(\d+)$/);
  let stem=m?m[1]:String(original)+'_',width=m?m[2].length:2;
  let n=m?Number(m[2]):0;
  if(!Number.isSafeInteger(n)||n>=Number.MAX_SAFE_INTEGER-1600)throw Error('Номер объекта вне диапазона');
  for(const name of used){
   const t=String(name).match(/^(.*?)(\d+)$/);
   if(t&&t[1].toLowerCase()===stem.toLowerCase()&&Number.isSafeInteger(Number(t[2])))n=Math.max(n,Number(t[2]))
  }
  const occupied=new Set([...used].map(v=>String(v).toLowerCase()));
  let candidate;
  do{if(n>=Number.MAX_SAFE_INTEGER-1)throw Error('Номер объекта вне диапазона');candidate=stem+String(++n).padStart(width,'0')}while(occupied.has(candidate.toLowerCase()));
  if(candidate.length>100)throw Error('Имя копии слишком длинное');
  return candidate
 }
 function copyObject052(o,delta,used){
  const q=snapshot0214(o);q.id=uid();delete q.group;delete q.alphaLocked;q.name=nextCopy052(o.name,used);used.add(q.name);
  q.pos=o.pos.map((v,j)=>v+delta[j]);if(q.aim)q.aim=o.aim.map((v,j)=>v+delta[j]);
  if([...q.pos,...(q.aim||[])].some(v=>!Number.isFinite(v)||Math.abs(v)>100000))throw Error('Координата вне диапазона');
  return q
 }
 function commitCopies052(copies){
  change(()=>{project.objects.push(...copies);selected=copies.at(-1).id});
  say('Создано: '+copies.map(x=>x.name).join(', '),'good');return copies
 }
 duplicateObjects0216=function(o,count,delta){
  if(!o||!Number.isInteger(count)||count<1||count>100||!Array.isArray(delta)||delta.length!==3||!delta.every(Number.isFinite)||project.objects.length+count>1500)throw Error('Проверь количество и шаг. Максимум 1500 объектов.');
  const used=new Set(project.objects.map(x=>x.name)),copies=[];
  for(let i=1;i<=count;i++)copies.push(copyObject052(o,delta.map(v=>v*i),used));
  return commitCopies052(copies)
 };
 workspaceUI080.duplicateSelection=objects=>{
  if(!Array.isArray(objects)||!objects.length||objects.some(o=>!project.objects.includes(o))||project.objects.length+objects.length>1500)throw Error('Проверь выделение. Максимум 1500 объектов.');
  const used=new Set(project.objects.map(x=>x.name)),offset=Math.max(1,...objects.map(o=>o.type==='projector'?1:dimensions(o)[0]*o.scale));
  return commitCopies052(objects.map(o=>copyObject052(o,[offset,0,0],used)))
 };
 // Display inspector values compactly while leaving project precision unchanged.
 const field052=field;
 field=function(label,key,value,options={}){
  if((options.type||'number')==='number'&&!options.options&&typeof value==='number'&&Number.isFinite(value))value=Number(value.toPrecision(12));
  return field052(label,key,value,options)
 };
 let wheelKey052='',wheelAccum052=0,wheelAt052=0;
 function wheelSelector052(el){
  if(el.id)return '#'+CSS.escape(el.id);
  for(const attr of ['data-key','data-map-field','data-server','data-layer-field','data-field']){
   const v=el.getAttribute(attr);if(v!==null){
    const sel='input['+attr+'="'+CSS.escape(v)+'"]';
    for(const parent of ['#modal[open]','#inspector','#mapping','#feed','#show','#calibration','#layers']){
     if(el.closest(parent)&&document.querySelectorAll(parent+' '+sel).length===1)return parent+' '+sel
    }
    if(document.querySelectorAll(sel).length===1)return sel
   }
  }
  return ''
 }
 document.addEventListener('wheel',e=>{
  const el=document.activeElement;
  if(!(el instanceof HTMLInputElement)||el.type!=='number'||el.disabled||el.readOnly||e.ctrlKey||e.metaKey||!e.deltaY||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
  if(e.target!==el&&!el.contains(e.target))return;
  e.preventDefault();e.stopImmediatePropagation();
  const selector=wheelSelector052(el),identity=selector||el,now=performance.now();
  if(wheelKey052!==identity||now-wheelAt052>250||wheelAccum052*e.deltaY<0)wheelAccum052=0;
  wheelKey052=identity;wheelAt052=now;
  let notches=0;
  if(e.deltaMode){notches=-Math.sign(e.deltaY)*Math.min(5,Math.max(1,Math.round(Math.abs(e.deltaY))))}
  else{wheelAccum052+=e.deltaY;notches=-Math.trunc(wheelAccum052/40);if(!notches)return;wheelAccum052-=(-notches)*40;notches=Math.max(-8,Math.min(8,notches))}
  const raw=el.getAttribute('step'),integer=el.dataset.int==='1'||raw==='1'||!!el.dataset.mapField||(el.dataset.server&&el.dataset.server!=='fps');
  let step=raw&&raw!=='any'?Number(raw):integer||!raw?1:.1;
  if(!Number.isFinite(step)||step<=0)step=integer?1:.1;
  if(e.shiftKey)step*=10;
  if(e.altKey&&!integer)step/=10;
  const min=el.min!==''?Number(el.min):-Infinity,max=el.max!==''?Number(el.max):Infinity;
  const value=wheelValue052(el.value,step,min,max,integer,notches);if(value===null||Number(el.value)===value)return;
  const scroll=el.closest('#inspector');const top=scroll?.scrollTop;
  el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));
  if(el.isConnected)el.dispatchEvent(new Event('change',{bubbles:true}));
  // Mapping inspector has explicit Apply buttons, so a wheel edit commits through its normal validation path.
  if(el.isConnected&&el.dataset.mapField){const apply=$('#directApply023')||$('#mapApply');if(apply&&!apply.disabled)apply.click()}
  const next=el.isConnected?el:selector?document.querySelector(selector):null;
  if(next&&!next.disabled){next.focus({preventScroll:true});if(scroll&&top!==undefined)scroll.scrollTop=top}
 },{capture:true,passive:false});

 // Clip a polygon in camera coordinates with interpolated target UVs.
 function clipMask052(poly,dist){
  let result=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b);
   if(da>=0)result.push(a);
   if((da>=0)!==(db>=0)){const t=da/(da-db);result.push(a.map((x,j)=>x+(b[j]-x)*t))}
  }
  return result
 }
 function cameraMask052(pj,faces){
  const b=projectorBasis(pj),hw=1/(2*pj.throw),hh=hw*pj.pxH/pj.pxW,sx=2*(pj.shiftX||0)/100,sy=2*(pj.shiftY||0)/100;
  if(!b||!(hw>0&&hh>0)||![hw,hh,sx,sy].every(Number.isFinite))throw Error('Некорректная оптика '+pj.name);
  const planes=[p=>p[2]-1e-6,p=>p[0]-hw*(sx-1)*p[2],p=>hw*(sx+1)*p[2]-p[0],p=>p[1]-hh*(sy-1)*p[2],p=>hh*(sy+1)*p[2]-p[1]];
  const out=[];
  for(const f of faces){
   let polygon=f.v.map((v,i)=>{const d=sub(v,pj.pos);return [dot(d,b.r),dot(d,b.u),dot(d,b.f),f.uv[i][0],f.uv[i][1]]});
   for(const test of planes){polygon=clipMask052(polygon,test);if(polygon.length<3)break}
   if(polygon.length>=3)out.push(polygon)
  }
  return {polygons:out,project:p=>[(p[0]/(hw*p[2])-sx+1)/2,(1-p[1]/(hh*p[2])+sy)/2]}
 }
 function maskFaces052(o){
  // Use the same geometry and UVs as the Stage renderer.
  let f=mesh(o,true);
  if(!f.length||f.length>65536)throw Error('Геометрия недоступна или превышает лимит 65536 полигонов');
  return f.map(a=>({v:a.v.map(v=>world(o,v)),uv:a.uv}))
 }
 function paintMask052(g,polys,W,H){
  g.fillStyle='#fff';
  // Render each polygon separately: intersecting footprints are a union, never XOR.
  for(const p of polys){
   if(p.length<3||p.some(x=>!x.every(Number.isFinite)))continue;
   g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0]*W,v[1]*H):g.moveTo(v[0]*W,v[1]*H));g.closePath();g.fill()
  }
 }
 async function makeMask052(o,mode,target){
  const [W,H]=resolution(o);
  if(![W,H].every(Number.isSafeInteger)||W<1||H<1||Math.max(W,H)>32768||W*H>32e6)throw Error('Маска: максимум 32768 px по стороне и 32 Мп без уменьшения разрешения');
  const c=mediaCanvas(W,H),g=c.getContext('2d',{willReadFrequently:true});if(!g)throw Error('Не удалось выделить PNG-полотно');
  g.fillStyle='#000';g.fillRect(0,0,W,H);
  if(mode==='geometry'){
   if(o.type==='projector')throw Error('Для проектора выбери поверхность проекции');
   if(['led','ring','curve','surface'].includes(o.type)){g.fillStyle='#fff';g.fillRect(0,0,W,H)}
   else if(o.type==='mask'){
    const im=await imageData(o.image);g.drawImage(im,0,0,W,H)
   }else if(o.type==='model'&&o.hasUV){paintMask052(g,maskFaces052(o).map(f=>f.uv.map(p=>[p[0],1-p[1]])),W,H)}
   else throw Error('Нет UV-геометрии')
  }else if(mode==='coverage'){
   if(o.type==='projector')throw Error('Выбери поверхность для общей маски покрытия');
   const faces=maskFaces052(o),ps=project.objects.filter(p=>p.visible&&p.type==='projector');
   if(!ps.length)throw Error('Включи хотя бы один проектор');
   if(ps.length*faces.length>200000)throw Error('Слишком сложная геометрия для расчёта покрытия');
   let count=0;for(const pj of ps){const z=cameraMask052(pj,faces);count+=z.polygons.length;paintMask052(g,z.polygons.map(p=>p.map(x=>[x[3],1-x[4]])),W,H)}
   if(!count)throw Error('Проекторы не попадают на выбранную поверхность');
   if(o.type==='mask'){
    const im=await imageData(o.image);g.globalCompositeOperation='destination-in';g.drawImage(im,0,0,W,H);g.globalCompositeOperation='source-over'
   }
  }else if(mode==='projector'){
   if(o.type!=='projector'||!target||!mediaTarget(target)||target.type==='projector')throw Error('Выбери поверхность проекции');
   // PNG silhouettes on a rectangular target need their contour mesh for projector-space masks.
   if(target.type==='mask'&&(target.geometry!=='contour'||!target.maskRects?.length))throw Error('Для PNG-поверхности сначала включи геометрию по контуру');
   const z=cameraMask052(o,maskFaces052(target));
   if(!z.polygons.length)throw Error('Проектор не попадает на выбранную поверхность');
   paintMask052(g,z.polygons.map(p=>p.map(z.project)),W,H)
  }else throw Error('Неизвестный режим маски');
  const data=c.toDataURL('image/png');if(!data.startsWith('data:image/png;base64,')||data.length>17*1024*1024)throw Error('PNG не создан или превышает лимит библиотеки');
  const im=await imageData(data);if(im.naturalWidth!==W||im.naturalHeight!==H)throw Error('PNG не совпадает с разрешением');
  return {id:uid(),name:('mask_'+o.name+'_'+mode+'_'+W+'x'+H+'.png').slice(0,180),kind:'image',data,w:W,h:H,duration:0}
 }
 function autoMaskDialog052(o){
  const targets=project.objects.filter(t=>t.visible&&mediaTarget(t)&&t.type!=='projector');
  const picked=targets.find(t=>t.id===project.target)||targets[0],owner=project,old=o.opacityMask022;
  modal('Generate Mask · '+o.name,'<div class="field"><label>Режим</label><select id="maskMode052">'+(o.type==='projector'?'<option value="projector">Растр проектора / контур цели</option>':'<option value="geometry">По геометрии экрана (UV)</option><option value="coverage">Покрытие видимых проекторов</option>')+'</select></div>'+(o.type==='projector'?'<div class="field"><label>Поверхность проекции</label><select id="maskTarget052">'+targets.map(t=>'<option value="'+safe(t.id)+'" '+(t===picked?'selected':'')+'>'+safe(t.name)+'</option>').join('')+'</select></div>':'')+'<p class="note">'+resolution(o).join(' × ')+' px · белый пропускает, чёрный блокирует. Контент и геометрия не изменяются. '+(old?'Текущая маска будет заменена после подтверждения. ':'')+'Расчётная маска без учёта препятствий, Blend, Warp и реальной калибровки.</p><div id="maskStatus052" class="note"></div>',()=>{
   const mode=$('#maskMode052').value,t=targets.find(t=>t.id===$('#maskTarget052')?.value);
   if(old&&!confirm('Заменить назначенную маску '+o.name+'?'))return false;
   const button=$('#modalOK'),dialog=$('#modal'),status=$('#maskStatus052'),rev=revision;
   button.disabled=true;status.textContent='Генерация PNG…';
   Promise.resolve().then(()=>makeMask052(o,mode,t)).then(a=>{
    if(project!==owner||!dialog.open||!status.isConnected||revision!==rev||!owner.objects.includes(o))return;
    const same=mediaAssets().find(x=>x.kind==='image'&&x.w===a.w&&x.h===a.h&&x.data===a.data);
    if(same)a=same;
    else if(mediaAssets().length>=100||mediaAssets().reduce((n,x)=>n+x.data.length,0)+a.data.length>32*1024*1024)throw Error('Лимит медиа библиотеки. Удали ненужные файлы.');
    change(()=>{if(!same)project.media=[...mediaAssets(),a];o.opacityMask022={id:a.id,mode:'white'}});
    mediaElement(a);mediaChanged();renderMapping();dialog.close();say('Маска создана: '+o.name+' · '+a.w+' × '+a.h,'good')
   }).catch(e=>{if(status.isConnected)status.textContent=e.message||String(e);say(e.message||String(e),'bad')}).finally(()=>{if(status.isConnected)button.disabled=false});
   return false
  },'Generate & Assign')
 }
 const mapping052=renderMapping;
 renderMapping=function(){
  mapping052();if(tab!=='mapping')return;const o=mapObject(),bar=$('#mapping .mapbar');
  if(!o||!bar)return;
  const b=document.createElement('button');b.type='button';b.textContent='Generate Mask';b.title='Создать PNG по геометрии или проекции';b.onclick=()=>autoMaskDialog052(o);bar.append(b);
  if(o.opacityMask022){
   const a=mediaAsset(o.opacityMask022.id);if(!a)return;
   const note=document.createElement('span');note.className='note';note.textContent='Mask: '+a.name+' · '+a.w+'×'+a.h;bar.append(note);
   const more=document.createElement('details');more.className='compactMore050';const label=document.createElement('summary');label.textContent='Mask options';const panel=document.createElement('div');panel.className='utility-list025';more.append(label,panel);
   for(const [title,fn] of [['Export PNG',()=>download(a.name,a.data,'image/png')],['Remove mask',()=>{if(confirm('Снять маску с '+o.name+'?')){change(()=>delete o.opacityMask022);mediaChanged()}}]]){
    const x=document.createElement('button');x.type='button';x.textContent=title;x.onclick=()=>{more.open=false;fn()};panel.append(x)
   }
   bar.append(more)
  }
 };


 // Surface tools: no new persistent schema; reuse mapped model and native planar surface.
 function uniqueSurface054(stem){
  let i=1,n;const occupied=new Set(project.objects.map(x=>String(x.name).toLowerCase()));
  do{n=stem+'_'+String(i++).padStart(2,'0')}while(occupied.has(n.toLowerCase()));return n
 }
 function validSurfaceName054(n){
  if(!/^[A-Za-z0-9][A-Za-z0-9_. -]{0,69}$/.test(n)||/[. ]$/.test(n)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(n))throw Error('Для переноса используй латинское имя (до 70 символов).');
  if(project.objects.some(x=>String(x.name).toLowerCase()===n.toLowerCase()))throw Error('Имя уже используется: '+n);
  return n
 }
 function cubeGeometry054(w,h,d){
  if(![w,h,d].every(v=>Number.isFinite(v)&&v>=.001&&v<=10000))throw Error('Размеры куба должны быть 0.001–10000 м');
  const x=w/2,y=h/2,z=d/2;
  const quads=[
   [[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]], // front +Z
   [[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]], // right +X
   [[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]], // back -Z
   [[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]], // left -X
   [[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]], // top +Y
   [[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]] // bottom -Y
  ],vertices=[],uvs=[],faces=[];
  for(const [i,quad] of quads.entries()){
   const col=i%3,row=Math.floor(i/3),u0=col/3,u1=(col+1)/3,v0=1-(row+1)/2,v1=1-row/2,b=vertices.length;
   vertices.push(...quad);uvs.push([u0,v0],[u1,v0],[u1,v1],[u0,v1]);faces.push([0,1,2,3].map(j=>[b+j,b+j]))
  }
  return {vertices,uvs,faces,hasUV:true}
 }

 // 0514: canonical cube UV layouts. Back rotates 180 degrees in the folded cross.
 const uvNames0514=['Front','Right','Back','Left','Top','Bottom'];
 const uvColors0514=['#ad4545','#32825c','#3567b2','#ac8633','#7656a0','#328a96'];
 function cubeLayout0514(mode){
  if(mode==='cross')return {cols:3,rows:4,cells:[[1,1,0],[2,1,0],[1,3,180],[0,1,0],[1,0,0],[1,2,0]]};
  if(mode==='atlas')return {cols:3,rows:2,cells:Array.from({length:6},(_,i)=>[i%3,Math.floor(i/3),0])};
  throw Error('Unknown cube UV layout')
 }
 function cubeUV0514(w,h,d,mode){
  const g=cubeGeometry054(w,h,d),l=cubeLayout0514(mode);
  g.uvs=l.cells.flatMap(([x,y,r])=>{
   const a=[[x/l.cols,1-(y+1)/l.rows],[(x+1)/l.cols,1-(y+1)/l.rows],[(x+1)/l.cols,1-y/l.rows],[x/l.cols,1-y/l.rows]];
   return r===180?[a[2],a[3],a[0],a[1]]:a
  });return g
 }
 function cubeRaster0514(pw,ph,mode){
  const l=cubeLayout0514(mode),W=l.cols*pw,H=l.rows*ph;
  if(![pw,ph].every(n=>Number.isSafeInteger(n)&&n>0&&n<=8192)||W*H>32e6||Math.max(W,H)>8192)throw Error('UV: максимум 8192 px по стороне и 32 Мп для всего полотна');
  return [W,H]
 }
 function cubeInfo0514(o){
  if(!o||o.type!=='model'||!o.mapped||!o.hasUV||o.vertices?.length!==24||o.uvs?.length!==24||o.faces?.length!==6)return null;
  const dims=[0,1,2].map(i=>Math.max(...o.vertices.map(v=>v[i]))-Math.min(...o.vertices.map(v=>v[i])));
  if(dims.some(v=>!Number.isFinite(v)||v<.001||v>10000))return null;
  const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>Array.isArray(v)?Array.isArray(b[i])&&eq(v,b[i]):Number.isFinite(v)&&Math.abs(v-b[i])<1e-7);
  for(const mode of ['cross','atlas']){
   const g=cubeUV0514(...dims,mode),l=cubeLayout0514(mode),pw=o.pxW/l.cols,ph=o.pxH/l.rows;
   if(Number.isInteger(pw)&&Number.isInteger(ph)&&pw>0&&ph>0&&eq(o.vertices,g.vertices)&&eq(o.uvs,g.uvs)&&eq(o.faces,g.faces))return {mode,dims,pw,ph,l}
  }return null
 }
 function uvFacePolys0514(o){return (o.faces||[]).map(f=>f.map(p=>{const uv=o.uvs[p[1]];return uv?[uv[0],1-uv[1]]:null})).filter(f=>f.length>=3&&f.every(p=>p&&p.every(Number.isFinite)))}
 function uvPath0514(g,p){g.beginPath();p.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath()}
 function uvContains0514(p,x,y){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
 function uvAsset0514(o,c,tag){
  const data=c.toDataURL('image/png');if(!data.startsWith('data:image/png;base64,')||data.length>16*1024*1024)throw Error('PNG превышает допустимый размер');
  const id=uid(),stem=o.name+'_'+tag;let v=1;while(mediaAssets().some(a=>a.name===stem+'_'+String(v).padStart(2,'0')+'.png'))v++;return {id,name:(stem+'_'+String(v).padStart(2,'0')+'.png').slice(0,180),kind:'image',w:c.width,h:c.height,data,duration:0}
 }
 function uvLimit0514(assets){if(mediaAssets().length+assets.length>100||[...mediaAssets(),...assets].reduce((n,x)=>n+x.data.length,0)>32*1024*1024)throw Error('Лимит Media Library: освободи место перед созданием UV PNG')}
 function uvMask0514(o){const [W,H]=resolution(o);if(W<1||H<1||W*H>32e6||Math.max(W,H)>8192)throw Error('UV mask: размер превышает лимит');const c=mediaCanvas(W,H),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,W,H);paintMask052(g,uvFacePolys0514(o),W,H);return uvAsset0514(o,c,'UV_mask')}
 function uvTest0514(o){
  const q=cubeInfo0514(o);if(!q)throw Error('UV Test: выбери куб Cross или Atlas');
  const [W,H]=cubeRaster0514(q.pw,q.ph,q.mode),c=mediaCanvas(W,H),g=c.getContext('2d'),w=q.pw,h=q.ph;
  g.fillStyle='#000';g.fillRect(0,0,W,H);
  q.l.cells.forEach(([x,y,r],i)=>{
   g.save();g.translate((x+.5)*w,(y+.5)*h);if(r)g.rotate(Math.PI);g.translate(-w/2,-h/2);
   g.fillStyle=uvColors0514[i];g.fillRect(0,0,w,h);g.strokeStyle='#ffffff55';g.lineWidth=Math.max(1,Math.min(w,h)/600);
   for(let j=1;j<8;j++){g.beginPath();g.moveTo(j*w/8,0);g.lineTo(j*w/8,h);g.moveTo(0,j*h/8);g.lineTo(w,j*h/8);g.stroke()}
   g.strokeStyle='#fff';g.lineWidth=Math.max(1,Math.min(w,h)/130);g.strokeRect(g.lineWidth/2,g.lineWidth/2,w-g.lineWidth,h-g.lineWidth);
   g.beginPath();g.moveTo(w*.5,h*.39);g.lineTo(w*.5,h*.10);g.moveTo(w*.35,h*.23);g.lineTo(w*.5,h*.10);g.lineTo(w*.65,h*.23);g.stroke();
   g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.max(1,Math.min(w/8,h/9))+'px sans-serif';g.fillText(uvNames0514[i].toUpperCase(),w/2,h*.57,w*.9);g.font=Math.max(1,Math.min(w/13,h/14))+'px sans-serif';g.fillText(w+' × '+h,w/2,h*.76,w*.9);
   g.textAlign='left';g.fillText('L',w*.08,h*.9);g.textAlign='right';g.fillText('R',w*.92,h*.9);g.restore()
  });return uvAsset0514(o,c,'UV_test')
 }
 function uvApply0514(o,a,mask=null){
  const stem=n=>String(n).replace(/_\d+\.png$/i,'');
  const reuse=x=>mediaAssets().find(t=>t.kind===x.kind&&t.w===x.w&&t.h===x.h&&stem(t.name)===stem(x.name)&&t.data===x.data)||x;
  a=reuse(a);if(mask)mask=reuse(mask);const list=(mask?[a,mask]:[a]).filter(x=>!mediaAsset(x.id));uvLimit0514(list);
  change(()=>{project.media=[...mediaAssets(),...list];o.mediaId=a.id;o.mediaFit='stretch';delete o.contentMap;if(mask)o.opacityMask022={id:mask.id,mode:'white'}});
  mediaElement(a);if(mask)mediaElement(mask);mapAssetId=a.id;mediaChanged();say('UV atlas: '+a.name+' · '+a.w+'×'+a.h,'good')
 }
 function uvOverlay0514(g,o,w,h,active=-1){
  const p=uvFacePolys0514(o),q=cubeInfo0514(o);if(p.length>40000)return;
  g.save();g.lineWidth=Math.max(1,Math.min(w,h)/450);
  p.forEach((f,i)=>{const a=f.map(v=>[v[0]*w,v[1]*h]);uvPath0514(g,a);g.strokeStyle=i===active?'#ffe08a':'#d9e8f4aa';g.stroke();if(i===active){g.fillStyle='#ffdc5d33';g.fill()}if(q){const x=a.reduce((s,v)=>s+v[0],0)/a.length,y=a.reduce((s,v)=>s+v[1],0)/a.length;g.font='bold '+Math.max(8,Math.min(w/24,h/18,17))+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#101820d0';g.fillRect(x-31,y-10,62,20);g.fillStyle='#fff';g.fillText(uvNames0514[i],x,y)}});
  g.restore()
 }
 function uvCopy0514(o,mode){
  const q=cubeInfo0514(o);if(!q||mode===q.mode)throw Error('Выбери другую развёртку');
  const [W,H]=cubeRaster0514(q.pw,q.ph,mode);if(project.objects.length>=1500)throw Error('Лимит объектов');
  const n=uniqueSurface054('CUBE_'+mode.toUpperCase()),p=make('model',n,{...cubeUV0514(...q.dims,mode),mapped:true,pxW:W,pxH:H,exportRole0517:modelRole0517(o),pos:o.pos.slice(),rot:o.rot.slice(),scale:o.scale,color:o.color});
  const mask=mode==='cross'?uvMask0514(p):null;if(mask)uvLimit0514([mask]);
  change(()=>{if(mask){project.media=[...mediaAssets(),mask];p.opacityMask022={id:mask.id,mode:'white'}}project.objects.push(p);selected=p.id});
  if(mask)mediaElement(mask);say('Создана отдельная модель '+n+'; исходник и Timeline сохранены','good');switchTab('stage')
 }

 function cubeSurfaces054(n,w,h,d,pw,ph){
  const center=[0,h/2,0];
  const specs=[
   ['Front',[0,0,d/2],[0,0,0],w,h],
   ['Right',[w/2,0,0],[0,90,0],d,h],
   ['Back',[0,0,-d/2],[0,180,0],w,h],
   ['Left',[-w/2,0,0],[0,-90,0],d,h],
   ['Top',[0,h/2,0],[-90,0,0],w,d],
   ['Bottom',[0,-h/2,0],[90,0,0],w,d]
  ];
  return specs.map(([suffix,offset,rot,width,height])=>({name:n+'_'+suffix,pos:center.map((v,i)=>v+offset[i]),rot,width,height,pxW:pw,pxH:ph}))
 }
 function cubeDialog054(){
  modal('Surface · Cube / Box','<div class="formgrid"><div><label>Имя</label><input id="cubeName054" value="'+safe(uniqueSurface054('CUBE'))+'"></div><div><label>Ширина X · м</label><input id="cubeW054" type="number" min=".001" max="10000" step=".1" value="3"></div><div><label>Высота Y · м</label><input id="cubeH054" type="number" min=".001" max="10000" step=".1" value="3"></div><div><label>Глубина Z · м</label><input id="cubeD054" type="number" min=".001" max="10000" step=".1" value="3"></div><div><label>Ширина грани · px</label><input id="cubePW054" type="number" min="1" max="8192" step="1" value="1024"></div><div><label>Высота грани · px</label><input id="cubePH054" type="number" min="1" max="8192" step="1" value="1024"></div></div><div class="field"><label>Режим</label><select id="cubeMode054"><option value="cross">Один UV-mapped screen · Cross 3 × 4</option><option value="atlas">Один UV-mapped screen · Atlas 3 × 2</option><option value="planes">Projection · 6 Surface в группе</option></select></div><p class="note">Projection: шесть независимых плоскостей для настройки проекторов. Cross — крестообразная развёртка; Atlas — компактная сетка. Для Cross создаётся маска пустых зон. Автоматическая расстановка сразу по всему объёму пока не поддерживается.</p>',()=>{
   const n=validSurfaceName054($('#cubeName054').value.trim()),w=Number($('#cubeW054').value),h=Number($('#cubeH054').value),d=Number($('#cubeD054').value),pw=Number($('#cubePW054').value),ph=Number($('#cubePH054').value);
   if(![pw,ph].every(v=>Number.isInteger(v)&&v>=1&&v<=8192)||6*pw*ph>32e6)throw Error('Проверь растр; максимум 32 Мп для всей развёртки');
   if(project.objects.length>=1500)throw Error('Лимит объектов');
   const mode=$('#cubeMode054').value;
   if(mode==='planes'){
    if(project.objects.length+6>1500)throw Error('Лимит объектов');
    const specs=cubeSurfaces054(n,w,h,d,pw,ph);for(const q of specs)validSurfaceName054(q.name);
    const group={id:uid(),name:n},parts=specs.map(q=>make('surface',q.name,{...q,group:{...group}}));
    change(()=>{project.objects.push(...parts);selected=project.target=parts[0].id});switchTab('stage');fit();say('Создан '+n+' · 6 Surface','good')
   }else{
    const [W,H]=cubeRaster0514(pw,ph,mode),o=make('model',n,{...cubeUV0514(w,h,d,mode),mapped:true,pxW:W,pxH:H,pos:[0,h/2,0],exportRole0517:'surface'});
    const mask=mode==='cross'?uvMask0514(o):null;if(mask)uvLimit0514([mask]);
    change(()=>{if(mask){project.media=[...mediaAssets(),mask];o.opacityMask022={id:mask.id,mode:'white'}}project.objects.push(o);selected=o.id});
    if(mask)mediaElement(mask);switchTab('stage');fit();say('Создан '+o.name+' · '+o.pxW+'×'+o.pxH,'good')
   }
  },'Create Cube')
 }

 // 0521: new OBJ imports only; no modifications to cube geometry, camera or export UV.
 function objBounds0521(geo,scale=1,up='y'){
  if(![1,.01,.001,.0254,.3048].includes(scale)||!['y','z'].includes(up))throw Error('Проверь единицы и ось Up');
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],used=new Set();
  for(const f of geo.faces)for(const p of f)used.add(p[0]);
  for(const i of used){let [x,y,z]=geo.vertices[i];const p=(up==='z'?[x,z,-y]:[x,y,z]).map(v=>v*scale);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}
  const size=hi.map((v,i)=>v-lo[i]),centerFloor=[-lo[0]/2-hi[0]/2,-lo[1],-lo[2]/2-hi[2]/2];if(![...lo,...hi,...size,...centerFloor].every(Number.isFinite))throw Error('Некорректный диапазон координат OBJ');
  return {lo,hi,size,used:used.size,centerFloor}
 }
 function objAudit0521(geo){
  const b=objBounds0521(geo),r={vertices:geo.vertices.length,faces:geo.faces.length,triangles:0,missingUV:0,zeroUV:0,outsideUV:0,degenerate:0,concave:0,nonplanar:0,openEdges:0,nonmanifold:0,winding:0,unused:geo.vertices.length-b.used},edges=new Map();
  const sub3=(a,b)=>a.map((v,i)=>v-b[i]),dot3=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  for(const f of geo.faces){
   r.triangles+=f.length-2;const v=f.map(p=>geo.vertices[p[0]]),local=v.map(p=>sub3(p,v[0])),extent=Math.max(...local.map(p=>Math.hypot(...p))),eps=extent*extent*1e-10;
   let n=[0,0,0],badEdge=false;
   for(let i=0;i<f.length;i++){const j=(i+1)%f.length,a=f[i][0],b=f[j][0],k=a<b?a+':'+b:b+':'+a,e=edges.get(k)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(k,e);
    if(Math.hypot(...sub3(v[j],v[i]))<=extent*1e-10)badEdge=true;
    const c=cross3(local[i],local[j]);n=n.map((x,k)=>x+c[k])}
   const len=Math.hypot(...n);
   if(!Number.isFinite(len)||extent<=0||len<=eps||badEdge||new Set(f.map(p=>p[0])).size!==f.length)r.degenerate++;
   else{const normal=n.map(x=>x/len);
    if(local.some(p=>Math.abs(dot3(p,normal))>extent*1e-5))r.nonplanar++;
    if(local.some((p,i)=>dot3(cross3(sub3(local[(i+1)%f.length],p),sub3(local[(i+2)%f.length],local[(i+1)%f.length])),normal)<-eps))r.concave++;
   }
   const uv=f.map(p=>geo.uvs[p[1]]);
   if(uv.some(p=>!p))r.missingUV++;
   else{let area=0;for(let i=1;i+1<uv.length;i++){const a=sub3(uv[i],uv[0]),b=sub3(uv[i+1],uv[0]);area+=a[0]*b[1]-a[1]*b[0]}
    if(Math.abs(area)<=1e-12||!Number.isFinite(area))r.zeroUV++;
    if(uv.some(p=>p.some(x=>x< -1e-7||x>1+1e-7)))r.outsideUV++;
   }
  }
  for(const [count,direction] of edges.values()){if(count===1)r.openEdges++;else if(count>2)r.nonmanifold++;else if(direction!==0)r.winding++}
  r.canMap=geo.hasUV&&!r.missingUV&&!r.zeroUV&&!r.outsideUV&&!r.degenerate&&!r.concave&&!r.nonplanar;
  return r
 }
 function objAuditText0521(a){
  const warnings=[];
  for(const [n,label] of [[a.missingUV,'Грани без полной UV'],[a.zeroUV,'Грани с нулевой площадью UV'],[a.outsideUV,'Грани с UV вне 0–1'],[a.degenerate,'Вырожденные грани'],[a.concave,'Вогнутые полигоны (триангулируй в 3D-редакторе)'],[a.nonplanar,'Неплоские полигоны (триангулируй)'],[a.openEdges,'Открытые рёбра по индексам'],[a.nonmanifold,'Неманифолдные рёбра по индексам'],[a.winding,'Несогласованный обход соседних граней'],[a.unused,'Неиспользуемые вершины']])if(n)warnings.push(label+': '+n);
  return '<p><b>'+a.vertices+' вершин · '+a.faces+' полигонов · '+a.triangles+' треугольников (fan)</b></p><p>'+(a.canMap?'UV и геометрия прошли базовую проверку.':'Для переноса исправь UV/геометрию; пока доступна локальная декорация.')+'</p>'+(warnings.length?'<div class="warningbox">'+warnings.map(safe).join('<br>')+'</div>':'')+'<p class="note">Рёбра проверены по индексам (дубли вершин на швах не свариваются). Перекрытия UV, глобальное направление нормалей и самопересечения не проверяются. UV и порядок полигонов не изменяются.</p>'
 }
 function objTest0521(o){
  const [W,H]=resolution(o);if(![W,H].every(n=>Number.isSafeInteger(n)&&n>0)||W*H>32e6||Math.max(W,H)>8192)throw Error('UV test: максимум 8192 px и 32 Мп');
  const c=mediaCanvas(W,H),g=c.getContext('2d'),n=8;
  g.fillStyle='#19232e';g.fillRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const X=x*W/n,Y=y*H/n,w=W/n,h=H/n;
   g.fillStyle='hsl('+Math.round(210*x/(n-1)+24*y/(n-1))+' 62% '+(30+((x+y)%2)*12)+'%)';g.fillRect(X,Y,w,h);
   g.strokeStyle='#ffffff88';g.lineWidth=Math.max(1,Math.min(W,H)/900);g.strokeRect(X,Y,w,h);
   g.fillStyle='#fff';g.font='bold '+Math.max(1,Math.floor(Math.min(w,h)*.19))+'px sans-serif';g.fillText(String.fromCharCode(65+x)+(y+1),X+w/2,Y+h*.48,w*.90);
   g.font=Math.max(1,Math.floor(Math.min(w,h)*.12))+'px sans-serif';g.fillText('L → R',X+w/2,Y+h*.74,w*.90);
   g.strokeStyle='#fff';g.beginPath();g.moveTo(X+w*.5,Y+h*.33);g.lineTo(X+w*.5,Y+h*.10);g.lineTo(X+w*.39,Y+h*.21);g.moveTo(X+w*.5,Y+h*.10);g.lineTo(X+w*.61,Y+h*.21);g.stroke()
  }
  return uvAsset0514(o,c,'UV_test')
 }
 function installObjAudit0521(){
  const oldInspector=renderInspector;
  renderInspector=function(){oldInspector.apply(this,arguments);const o=obj();if(o?.type!=='model'||cubeInfo0514(o))return;const el=$('#inspector');if(!el)return;const d=document.createElement('div');d.innerHTML=block('Диагностика OBJ','<button id="auditOBJ0521" class="wide">Проверить геометрию и UV…</button>');el.prepend(d);
   $('#auditOBJ0521').onclick=()=>{try{modal('Диагностика OBJ · '+o.name,objAuditText0521(objAudit0521(o)),null,'Закрыть')}catch(e){say(e.message,'warn')}}
  }
 }

 function installSurface054(){
  const button=$('#addIce'),file=$('#fileOBJ');if(!button||!file)return;
  const planar=button.onclick;
  button.textContent='+ Surface ▾';
  button.onclick=()=>{
   modal('Add Surface','<div class="field"><label>Тип поверхности</label><select id="surfaceType054"><option value="plane">Plane / лёд / стена</option><option value="cube">Cube / параллелепипед</option><option value="obj">Import OBJ…</option></select></div><p class="note">Плоская поверхность или объёмная UV-модель.</p>',()=>{
    const v=$('#surfaceType054').value;
    if(v==='obj'){file.click();return}
    // Avoid the parent modal's automatic close closing the newly opened dialog.
    $('#modal').close();if(v==='cube')cubeDialog054();else planar.call(button);return false
   },'Continue')
  };
  file.onchange=async e=>{
   const f=e.target.files?.[0];e.target.value='';if(!f)return;
   const owner=project;
   try{
    if(f.size>MAXFILE)throw Error('OBJ больше 40 MB.');
    const geo=parseOBJ(await f.text());if(project!==owner)return;const audit=objAudit0521(geo);
    const fallback=uniqueSurface054('OBJ'),raw=f.name.replace(/\.obj$/i,'').replace(/[^A-Za-z0-9_. -]/g,'_').replace(/^[^A-Za-z0-9]+|[. ]+$/g,'').slice(0,55).replace(/[. ]+$/g,'');
    let suggested=raw||fallback;try{validSurfaceName054(suggested)}catch{suggested=fallback}
    modal('Импорт OBJ · геометрия и UV','<p>'+safe(f.name)+'</p>'+objAuditText0521(audit)+'<p id="objBounds0521" class="note"></p><div class="formgrid"><div><label>Имя</label><input id="objName054" value="'+safe(suggested)+'"></div><div><label>Единицы модели</label><select id="modelUnits054"><option value="1">Метры</option><option value="0.01">Сантиметры</option><option value="0.001">Миллиметры</option><option value="0.0254">Дюймы</option><option value="0.3048">Футы</option></select></div><div><label>Исходная ось Up</label><select id="modelUp054"><option value="y">Y вверх</option><option value="z">Z вверх</option></select></div><div><label>Ширина полотна · px</label><input id="objPW054" type="number" min="1" max="32768" step="1" value="1920"></div><div><label>Высота полотна · px</label><input id="objPH054" type="number" min="1" max="32768" step="1" value="1080"></div></div><div class="field"><label>Назначение модели</label><select id="objRole0517">'+(audit.canMap?'<option value="surface">Проекционная поверхность · Screen2</option><option value="led">LED-экран · LedScreen</option>':'')+'<option value="decoration">Декорация · только локальный предпросмотр</option></select></div><div class="field"><label>Размещение модели</label><select id="objPlace0521"><option value="origin">Сохранить исходное начало координат</option><option value="floor">Центр X/Z, нижняя точка на Y=0</option></select></div><p class="note">MTL и текстуры не импортируются. Для проекции используй UV Studio и собственное медиа.</p>',()=>{
     if(project!==owner)throw Error('Проект изменился');
     if(project.objects.length>=1500)throw Error('Лимит объектов');
     const n=validSurfaceName054($('#objName054').value.trim()),scale=Number($('#modelUnits054').value),rot=$('#modelUp054').value==='z'?[-90,0,0]:[0,0,0],role=$('#objRole0517').value,mapped=audit.canMap&&role!=='decoration',pw=Number($('#objPW054').value),ph=Number($('#objPH054').value);
     if(mapped&&(![pw,ph].every(v=>Number.isSafeInteger(v)&&v>0&&v<=32768)||pw*ph>32e6))throw Error('Проверь разрешение (максимум 32 Мп)');
     const b=objBounds0521(geo,scale,$('#modelUp054').value);if(b.size.some(v=>v>10000)||[...b.lo,...b.hi].some(v=>Math.abs(v)>100000))throw Error('Модель слишком велика / далеко от начала координат; проверь единицы');
     const pos=$('#objPlace0521').value==='floor'?b.centerFloor:[0,0,0];
     const o=make('model',n,{...geo,scale,rot,pos,...(mapped?{mapped:true,pxW:pw,pxH:ph,exportRole0517:role}:{})});
     change(()=>{project.objects.push(o);selected=o.id});switchTab('stage');fit();say('OBJ импортирован: '+n,'good')
    },'Импортировать OBJ');
    const refresh0521=()=>{try{const b=objBounds0521(geo,Number($('#modelUnits054').value),$('#modelUp054').value);$('#objBounds0521').textContent='Размер X × Y × Z: '+b.size.map(v=>fmt(v,3)).join(' × ')+' м · нижняя точка Y: '+fmt(b.lo[1],3)+' м'}catch(e){$('#objBounds0521').textContent=e.message}};
    $('#modelUnits054').onchange=refresh0521;$('#modelUp054').onchange=refresh0521;refresh0521();
   }catch(err){say(err.message||String(err),'bad');alert(err.message||String(err))}
  }
 }
 installSurface054();

 compact050();

 // Native AppKit shell negotiates menu ownership. Browser fallback stays intact.
 function nativeMenu051(){
  const channel=window.webkit?.messageHandlers?.d3pbNative;
  if(!channel)return;
  const nav=$('.menu024');
  if(!nav)return;
  const actions=new Map(),groups=[];
  for(const [gi,d] of [...nav.children].entries()){
   const label=d.querySelector(':scope > summary')?.textContent.trim();
   if(!label)continue;
   const entries=[];
   for(const [bi,b] of [...d.querySelectorAll('.drop024 > button')].entries()){
    const title=b.textContent.trim();
    if(!title)continue;
    const id='menu-'+gi+'-'+bi;
    // Native menu dispatch is not a trusted HTML user gesture. Open the existing picker UI first.
    if(label==='File'&&/^Open project/.test(title))actions.set(id,()=>openHome300());
    else if(label==='Create'&&/PNG screen|3D model/.test(title))actions.set(id,()=>modal(title,'<p>Выбери файл с диска.</p>',()=>{b.click()},'Choose file…'));
    else actions.set(id,()=>b.click());
    entries.push({id,title})
   }
   if(label==='Camera'){
    const id='camera-saved';
    actions.set(id,()=>{
     const select=$('#cameraSelect');
     if(!select)return;
     if(tab!=='stage')switchTab('stage');
     modal('Camera views','<label>Сохранённые виды</label><select id="nativeCamera051" style="width:100%">'+select.innerHTML+'</select>',()=>{
      select.value=$('#nativeCamera051').value;select.dispatchEvent(new Event('change',{bubbles:true}))
     },'Open')
    });
    entries.push({id,title:'Saved camera views…'})
   }
   if(entries.length)groups.push({title:label,items:entries})
  }
  window.d3pbNativeCommand051=id=>{
   if(busy||homeBusy300||$$('dialog').some(d=>d.open)){say('Сначала закрой текущее окно или дождись завершения операции.','warn');return false}
   const action=actions.get(id);if(!action)return false;
   action();return true
  };
  window.d3pbNativeReady051=()=>{nav.classList.add('d3pbHidden050');nav.style.setProperty('display','none','important');return true};
  // Quit hooks are registered independently before optional native menus.
  window.alphaRefreshMenus=()=>{
   const localized=hybridMenus(groups);
   if(window.alphaLocale)for(const group of localized){
    group.title=window.alphaLocale.translate(group.title);
    for(const item of group.items)item.title=window.alphaLocale.translate(item.title)
   }
   channel.postMessage({kind:'menus',groups:localized})
  };
  try{window.alphaRefreshMenus()}catch(e){console.warn('Native menu fallback',e)}
 }

// D3PB058: explicit per-projector screen bindings; legacy project targets are not guessed.
function pjTargets058(o,p=project){return Array.isArray(o.targetIds058)?o.targetIds058.map(id=>p.objects.find(x=>x.id===id&&x.type!=='projector'&&mediaTarget(x))).filter(Boolean):[]}
const load058=loadProject;
loadProject=function(raw){const p=JSON.parse(raw),r=load058(raw);for(const o of r.objects){if(o.type!=='projector')continue;const old=p.objects.find(x=>x.id===o.id);delete o.targetIds058;if(Array.isArray(old?.targetIds058))o.targetIds058=[...new Set(old.targetIds058.filter(id=>typeof id==='string'&&id.length<=120))].slice(0,100)}return r};
const make058=make;
make=function(type,name,extra={}){const o=make058(type,name,extra);if(type==='projector'&&!Array.isArray(o.targetIds058)){const t=project?.objects?.find(x=>x.id===project.target&&projectionSurface0517(x));if(t)o.targetIds058=[t.id]}return o};
const inspector058=renderInspector;
renderInspector=function(){inspector058();const o=obj();if(o?.type!=='projector')return;const el=$('#inspector');if(!el)return;const d=document.createElement('div'),assigned=pjTargets058(o);d.innerHTML=block('Projection targets · '+VERSION,'<div class="note">'+(Array.isArray(o.targetIds058)?(assigned.map(t=>safe(t.name)).join(', ')||'Цель не назначена'):'Не задано: существующие связи Designer сохраняются')+'</div><button id="pjTargets058" class="wide">Назначить поверхности…</button>');el.prepend(d);$('#pjTargets058').onclick=()=>{const targets=project.objects.filter(projectionSurface0517);modal('Projector targets · '+o.name,'<p class="note">Выбери все поверхности этого проектора. Другие проекторы не меняются.</p>'+targets.map(t=>'<label style="display:block"><input type="checkbox" data-pj-target058="'+safe(t.id)+'" '+(assigned.some(x=>x.id===t.id)?'checked':'')+'> '+safe(t.name)+'</label>').join(''),()=>{const ids=$$('[data-pj-target058]:checked').map(e=>e.dataset.pjTarget058);if(!ids.length)throw Error('Выбери хотя бы одну поверхность');change(()=>{o.targetIds058=ids});say('Цели '+o.name+' сохранены','good')},'Apply')}};

// D3PB0510_VIEW_BEGIN
// Preview only. Explicit targets are never replaced with the scene selection.
function projectionView0510(o){
 const ids=Array.isArray(o.targetIds058)?o.targetIds058:[project.target],fps=[];
 for(const id of new Set(ids)){
  const t=project.objects.find(x=>x.id===id);
  if(!t||!t.visible)continue;
  const p=targetPlane(id);if(!p)continue;
  const fp=footprints(o,p);
  if(fp.length===4&&fp.every(v=>v.every(Number.isFinite)))fps.push(fp);
 }
 const d=Math.hypot(...sub(o.aim,o.pos));
 const free=fps.length||!Number.isFinite(d)||d<1e-6?[]:projectorRays(o).map(ray=>add(o.pos,mul(ray,Math.min(d,10000))));
 return {fps,free:free.length===4&&free.every(v=>v.every(Number.isFinite))?free:[]};
}
function installProjectionView0510(){
 const oldDraw=draw,oldHeat=paintHeat,source=String(oldDraw);
 if(source.includes('projectionView0591(o)')||source.includes('previewFootprints058V('))return 'local-patch';
 if(!source.includes('paintHeat(pr)')||!source.includes('footprints(o,plane)')||!source.includes("$('#beams').checked")||!source.includes("$('#coverage').checked")){console.warn('D3PB 0.5.10: unsupported preview layout; kept existing drawing');return 'unsupported'}
 let active=null;
 paintHeat=function(pr){
  oldHeat.apply(this,arguments);
  if(!active)return;
  ctx.save();
  try{
   for(const o of project.objects.filter(v=>v.type==='projector'&&v.visible)){
    const pv=projectionView0510(o),p=pr(o.pos);
    for(const fp of pv.fps){
     const pp=fp.map(pr);
     if(active.coverage)poly(pp,$('#heatMap').checked?null:o.color+'25',o.color+'a0',1);
     if(active.beams)for(const corner of pp)line(p,corner,o.color+'50');
    }
    if(active.beams){
     if(pv.free.length){const pp=pv.free.map(pr);for(const corner of pp)line(p,corner,o.color+'50');poly(pp,null,o.color+'50',.8)}
     line(p,pr(o.aim),o.color+'a0',.8);
    }
   }
  }finally{ctx.restore()}
 };
 draw=function(){
  const beams=$('#beams'),coverage=$('#coverage');
  if(active||tab!=='stage'||!CW||!CH||previewClean||!beams||!coverage||(!beams.checked&&!coverage.checked))return oldDraw.apply(this,arguments);
  const state={beams:beams.checked,coverage:coverage.checked};active=state;
  beams.checked=false;coverage.checked=false;
  try{return oldDraw.apply(this,arguments)}
  finally{beams.checked=state.beams;coverage.checked=state.coverage;active=null}
 };
 // Some older controls retained the original function as their change handler.
 for(const el of $$('input,select,button')){if(el.onchange===oldDraw)el.onchange=draw;if(el.onclick===oldDraw)el.onclick=draw}
 return 'installed';
}
// D3PB0510_VIEW_END


 function uvStudio0514(o){
  if(!o||o.type!=='model'||!o.mapped||!o.hasUV)return;
  const owner=project,q=cubeInfo0514(o),polys=uvFacePolys0514(o),[W,H]=resolution(o);
  if(!W||!H||!polys.length||polys.length>40000)throw Error('UV layout unavailable');
  if(polys.length!==o.faces.length)throw Error('UV layout: incomplete face coordinates. Repair OBJ UV before editing.');
  const state={active:0,yaw:.7,pitch:.4,images:new Map(),hit:[],drag:null};
  modal('UV Mapping Studio · '+o.name,'<p class="note">'+(q?q.mode.toUpperCase()+' · 6 граней':polys.length+' UV полигонов OBJ')+' · '+W+' × '+H+' px. Одна модель / один UV atlas.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><section><b>UV Layout</b><canvas id="uvCanvas0514" style="display:block;width:100%;height:auto;background:#111822;cursor:crosshair"></canvas></section><section><b>3D Preview · drag to orbit</b><canvas id="uvModel0514" width="480" height="420" style="display:block;width:100%;background:#111822;cursor:grab"></canvas></section></div><div class="row"><span id="uvFace0514"></span>'+(projectionSurface0517(o)?'<button id="uvProjector0515">Проектор на грань…</button>':'')+'<button id="uvExport0514">Export UV PNG</button><button id="uvMask0514">Generate UV Mask</button>'+'<button id="uvTest0514">Тестовая UV-карта</button>'+(q?'<button id="uvCopy0514">Copy as '+(q.mode==='cross'?'Atlas':'Cross')+'</button>':'')+'</div>'+(q?'<div class="row"><label>Face media</label><select id="uvAsset0514"><option value="">Выбери PNG…</option>'+mediaAssets().filter(a=>a.kind==='image').map(a=>'<option value="'+safe(a.id)+'">'+safe(a.name)+'</option>').join('')+'</select><button id="uvAssign0514">Assign Face</button><button id="uvCompose0514" class="primary">Apply UV Atlas</button></div><p class="note">Назначь PNG каждой грани. Apply UV Atlas собирает один PNG; существующие клипы Timeline не меняются. Видео на отдельных гранях пока не поддерживается.</p>':'<p class="note">OBJ: просмотр UV и экспорт маски/шаблона. Назначение по отдельным произвольным полигонам пока не поддерживается.</p>')+'<p id="uvStatus0514" class="note"></p>',null,'Закрыть');
  const cv=$('#uvCanvas0514'),mv=$('#uvModel0514'),st=$('#uvStatus0514'),dialog=$('#modal');
  const gridToggle=document.createElement('input');gridToggle.type='checkbox';gridToggle.checked=true;
  const gridLabel=document.createElement('label');gridLabel.append(gridToggle,' Сетка');
  const exports=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent='Экспорт и маски';exports.append(summary,$('#uvExport0514'),$('#uvMask0514'),$('#uvTest0514'));
  $('#uvFace0514').after(gridLabel,exports);
  gridToggle.onchange=paint;
  const preview=cv.closest('section').parentElement;
  preview.classList.add('alpha-uv-preview');
  const ratio=Math.min(1,1024/W,1024/H);cv.width=Math.max(1,Math.round(W*ratio));cv.height=Math.max(1,Math.round(H*ratio));
  function valid(){return project===owner&&owner.objects.includes(o)&&dialog.open&&cv.isConnected}
  const run=fn=>async()=>{if(!valid()||state.busy)return;state.busy=true;const rev=revision;try{await fn(()=>{if(!valid()||revision!==rev)throw Error('Проект изменился')})}catch(e){if(valid())st.textContent=e.message||String(e);say(e.message||String(e),'warn')}finally{state.busy=false}};
  function faceText(){if(valid())$('#uvFace0514').textContent=q?uvNames0514[state.active]+(state.images.has(state.active)?' · PNG assigned':''):'Face '+(state.active+1)}
  function paintAtlas(g,w,h,base){
   g.fillStyle='#111822';g.fillRect(0,0,w,h);if(base)g.drawImage(base,0,0,w,h);
   if(q)for(const [i,im] of state.images){const [x,y,r]=q.l.cells[i],cw=w/q.l.cols,ch=h/q.l.rows;g.save();g.translate((x+.5)*cw,(y+.5)*ch);if(r)g.rotate(Math.PI);g.drawImage(im,-cw/2,-ch/2,cw,ch);g.restore()}
  }
  function paint(){
   if(!valid())return;const g=cv.getContext('2d'),base=objectMedia(o,true);paintAtlas(g,cv.width,cv.height,base);
   const tex=mediaCanvas(cv.width,cv.height);tex.getContext('2d').drawImage(cv,0,0);if(gridToggle.checked)uvOverlay0514(g,o,cv.width,cv.height,state.active);
   const c=mv.getContext('2d');c.fillStyle='#111822';c.fillRect(0,0,mv.width,mv.height);state.hit=[];
   if(polys.length>2000){c.fillStyle='#c1cbd2';c.fillText('3D preview: use Stage for large OBJ',12,24);faceText();return}
   const bounds=[0,1,2].map(i=>{let lo=Infinity,hi=-Infinity;for(const v of o.vertices){lo=Math.min(lo,v[i]);hi=Math.max(hi,v[i])}return [lo,hi]}),center=bounds.map(v=>(v[0]+v[1])/2),extent=Math.hypot(...bounds.map(v=>v[1]-v[0]))||1,k=330/extent;
   function view(v){let [x,y,z]=v.map((a,i)=>a-center[i]),a=x*Math.cos(state.yaw)-z*Math.sin(state.yaw),b=x*Math.sin(state.yaw)+z*Math.cos(state.yaw),t=y*Math.cos(state.pitch)-b*Math.sin(state.pitch),d=y*Math.sin(state.pitch)+b*Math.cos(state.pitch);return [240+k*a,210-k*t,d]}
   const faces=o.faces.map((f,i)=>({i,f,v:f.map(p=>view(o.vertices[p[0]]))})).sort((a,b)=>a.v.reduce((s,p)=>s+p[2],0)/a.v.length-b.v.reduce((s,p)=>s+p[2],0)/b.v.length);
   for(const f of faces){const p=f.v.map(v=>v.slice(0,2)),uv=f.f.map(v=>o.uvs[v[1]]);if(uv.some(v=>!v))continue;uvPath0514(c,p);c.fillStyle='#334352';c.fill();const src=uv.map(v=>[v[0]*tex.width,(1-v[1])*tex.height]);for(let j=1;j+1<p.length;j++)mediaTriangle(c,tex,[p[0],p[j],p[j+1]],[src[0],src[j],src[j+1]]);uvPath0514(c,p);c.lineWidth=f.i===state.active?3:1;c.strokeStyle=f.i===state.active?'#ffe08a':'#aabbcc';if(gridToggle.checked)c.stroke();state.hit.push({i:f.i,p})}faceText()
  }
  function point(e,c){const b=c.getBoundingClientRect();return [(e.clientX-b.left)*c.width/b.width,(e.clientY-b.top)*c.height/b.height]}
  cv.onclick=e=>{if(state.busy)return;const [x,y]=point(e,cv);const i=polys.findIndex(p=>uvContains0514(p,x/cv.width,y/cv.height));if(i>=0){state.active=i;paint()}};
  mv.onpointerdown=e=>{if(state.busy||e.button!==0)return;state.drag={x:e.clientX,y:e.clientY,moved:false};mv.setPointerCapture(e.pointerId)};
  mv.onpointermove=e=>{const d=state.drag;if(!d)return;const x=e.clientX-d.x,y=e.clientY-d.y;if(Math.abs(x)+Math.abs(y)>1)d.moved=true;d.x=e.clientX;d.y=e.clientY;state.yaw+=x*.012;state.pitch=Math.max(-1.5,Math.min(1.5,state.pitch+y*.012));paint()};
  mv.onpointerup=e=>{const d=state.drag;state.drag=null;if(d&&!d.moved){const p=point(e,mv),f=[...state.hit].reverse().find(x=>uvContains0514(x.p,...p));if(f){state.active=f.i;paint()}}};mv.onpointercancel=()=>{state.drag=null};mv.onlostpointercapture=()=>{state.drag=null};
  if($('#uvProjector0515'))$('#uvProjector0515').onclick=()=>{if(!valid()||state.busy)return;const i=state.active;dialog.close();projectorVolumeDialog0515(o,null,i)};
  $('#uvExport0514').onclick=run(async check=>{if(W*H>32e6||Math.max(W,H)>8192)throw Error('UV PNG size limit');const c=mediaCanvas(W,H);uvOverlay0514(c.getContext('2d'),o,W,H);check();await download(o.name+'_UV_layout.png',c.toDataURL('image/png'),'image/png');st.textContent='UV template exported'});
  $('#uvMask0514').onclick=run(async check=>{if(o.opacityMask022&&!confirm('Заменить существующую маску?'))return;const a=uvMask0514(o);uvLimit0514([a]);check();change(()=>{project.media=[...mediaAssets(),a];o.opacityMask022={id:a.id,mode:'white'}});mediaElement(a);mediaChanged();dialog.close();say('UV Mask назначена','good')});
  if(q){
   $('#uvTest0514').onclick=run(async check=>{if(!confirm('Назначить новую UV тестовую карту? Текущий Mapping будет заменён, Timeline не изменится.'))return;const a=uvTest0514(o),mask=q.mode==='cross'&&!o.opacityMask022?uvMask0514(o):null;check();uvApply0514(o,a,mask);dialog.close()});
   $('#uvCopy0514').onclick=run(async check=>{if(!confirm('Создать отдельную модель с другим UV? Исходник, проекторы и Timeline не меняются. Новая модель будет на том же месте.'))return;check();dialog.close();uvCopy0514(o,q.mode==='cross'?'atlas':'cross')});
   $('#uvAssign0514').onclick=run(async check=>{const a=mediaAsset($('#uvAsset0514').value),i=state.active;if(!a||a.kind!=='image')throw Error('Выбери PNG из Media Library');const im=await imageData(a.data);check();state.images.set(i,im);paint();st.textContent='Назначено '+state.images.size+' / 6 · Apply UV Atlas для сохранения'});
   $('#uvCompose0514').onclick=run(async check=>{if(!state.images.size)throw Error('Назначь хотя бы одну грань');if(!confirm('Собрать один новый PNG из выбранных граней? Текущий Mapping будет заменён. Timeline не изменится.'))return;cubeRaster0514(q.pw,q.ph,q.mode);const c=mediaCanvas(W,H);paintAtlas(c.getContext('2d'),W,H,objectMedia(o,true));const a=uvAsset0514(o,c,'UV_faces'),mask=q.mode==='cross'&&!o.opacityMask022?uvMask0514(o):null;check();uvApply0514(o,a,mask);dialog.close()});
  }
  if(!q)$('#uvTest0514').onclick=run(async check=>{if(!confirm('Назначить диагностическую UV-карту? Текущий Mapping модели будет заменён. Timeline не меняется.'))return;const a=objTest0521(o);check();uvApply0514(o,a);dialog.close()});
  paint();setTimeout(()=>{if(valid())paint()},300)
 }
 function installUV0514(){
  const oldRender=renderMapping,oldPaint=mapPaint;
  mapPaint=function(){oldPaint.apply(this,arguments);if(tab==='mapping'){const o=mapObject(),c=$('#mapCanvas_dst');if(o?.type==='model'&&o.mapped&&o.hasUV&&c&&$('#uvOverlay0514')?.checked)uvOverlay0514(c.getContext('2d'),o,c.width,c.height)}};
  renderMapping=function(){oldRender.apply(this,arguments);if(tab!=='mapping')return;const o=mapObject(),bar=$('#mapping .mapbar');if(o?.type!=='model'||!o.mapped||!o.hasUV||!bar)return;const b=document.createElement('button');b.type='button';b.textContent='UV Studio';b.onclick=()=>uvStudio0514(o);bar.append(b);const label=document.createElement('label');label.innerHTML='<input id="uvOverlay0514" type="checkbox" checked> UV outline';bar.append(label);$('#uvOverlay0514').onchange=mapPaint;mapPaint()};
  const oldInspector=renderInspector;renderInspector=function(){oldInspector.apply(this,arguments);const o=obj();if(o?.type!=='model'||!o.mapped||!o.hasUV)return;const box=document.createElement('div'),q=cubeInfo0514(o);box.innerHTML=block('UV Mapping · '+(q?q.mode.toUpperCase():'OBJ'),'<button id="openUV0514" class="wide">UV Studio…</button>');$('#inspector').prepend(box);$('#openUV0514').onclick=()=>uvStudio0514(o)};
 }


 // 0515: one target model, geometric face aiming, bounded ray tests.
 const volumeTarget0515=o=>o?.type==='model'&&o.mapped&&o.hasUV&&modelRole0517(o)==='surface';
 const projectionTarget0515=o=>o?.visible&&projectionSurface0517(o);
 const volumeFaces0515=o=>o.faces.map((f,i)=>({i,v:f.map(p=>world(o,o.vertices[p[0]])),uv:f.map(p=>o.uvs[p[1]])}));
 function face0515(o,i){
  const f=o.faces[i];if(!f||f.length<3)throw Error('Грань не найдена');
  const v=f.map(p=>world(o,o.vertices[p[0]])),center=mul(v.reduce(add,[0,0,0]),1/v.length);
  let normal=[0,0,0];for(let j=1;j+1<v.length;j++)normal=add(normal,cross(sub(v[j],v[0]),sub(v[j+1],v[0])));
  if(Math.hypot(...normal)<1e-8)throw Error('Грань вырождена');
  const n=norm(normal);
  if(v.some(p=>Math.abs(dot(sub(p,center),n))>1e-5*Math.max(1,Math.hypot(...sub(p,center)))))throw Error('Неплоский полигон: выбери отдельную грань');
  return {v,center,n}
 }
 function triangles0515(o,limit=2000){
  const out=[];for(const f of volumeFaces0515(o))for(let j=1;j+1<f.v.length;j++){
   const a=f.v[0],b=f.v[j],c=f.v[j+1],e1=sub(b,a),e2=sub(c,a),n=cross(e1,e2),area=Math.hypot(...n)/2;
   if(area<1e-10)continue;if(out.length>=limit)throw Error('Модель слишком сложна для текущего расчёта покрытия');
   out.push({face:f.i,a,e1,e2,n:norm(n),area,uv:[f.uv[0],f.uv[j],f.uv[j+1]]})
  }return out
 }
 function rayHit0515(origin,dir,tris,max=Infinity){
  let best=null,dist=max;
  for(const t of tris){const p=cross(dir,t.e2),det=dot(t.e1,p);if(Math.abs(det)<1e-9)continue;
   const s=sub(origin,t.a),u=dot(s,p)/det;if(u< -1e-8||u>1+1e-8)continue;
   const q=cross(s,t.e1),v=dot(dir,q)/det;if(v< -1e-8||u+v>1+1e-8)continue;
   const d=dot(t.e2,q)/det;if(d>1e-6&&d<dist){dist=d;best={t,u,v,d}}
  }return best
 }
 function createFacePJ0515(o,index,d,w,h,mn,mx,reverse=false){
  if(![d,w,h,mn,mx].every(Number.isFinite)||d<=0||d>10000||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>32768||h>32768||mn<.1||mx>20||mn>mx)throw Error('Проверь расстояние, растр и диапазон Throw');
  const f=face0515(o,index),pos=add(f.center,mul(f.n,reverse?-d:d)),q={pos,aim:f.center,pxW:w,pxH:h,roll:0,shiftX:0,shiftY:0,targetIds058:[o.id]};
  const b=projectorBasis(q),aspect=w/h;
  const hw=Math.max(...f.v.map(v=>Math.abs(dot(sub(v,f.center),b.r)))),hh=Math.max(...f.v.map(v=>Math.abs(dot(sub(v,f.center),b.u))));
  const maxFit=d/(2*Math.max(hw,hh*aspect));if(!Number.isFinite(maxFit)||maxFit<mn-1e-8)throw Error('Объектив не покрывает грань с этого расстояния');
  q.throw=Math.min(mx,maxFit);return q
 }
 function coverage0515(o,ps,limit=2000){
  const tris=triangles0515(o,limit);if(!tris.length)throw Error('Нет геометрии');
  if(tris.length*tris.length*Math.max(1,ps.length)*3>1800000)throw Error('Слишком много полигонов/проекторов для расчёта');
  let area=0,covered=0,overlap=0;const face=new Map();
  for(const t of tris){const row=face.get(t.face)||{area:0,covered:0,overlap:0};face.set(t.face,row);
   for(const [u,v] of [[1/6,1/6],[2/3,1/6],[1/6,2/3]]){
    const p=add(t.a,add(mul(t.e1,u),mul(t.e2,v))),weight=t.area/3;let count=0;
    for(const pj of ps){const delta=sub(p,pj.pos),d=Math.hypot(...delta);if(d<1e-6||dot(t.n,delta)>=0||!coverageContains(pj,p))continue;
     if(!rayHit0515(pj.pos,mul(delta,1/d),tris,Math.max(1e-6,d-1e-5)))count++;
    }
    area+=weight;row.area+=weight;if(count){covered+=weight;row.covered+=weight}if(count>1){overlap+=weight;row.overlap+=weight}
   }
  }return {covered:100*covered/area,overlap:100*overlap/area,faces:[...face].map(([i,r])=>({i,covered:100*r.covered/r.area,overlap:100*r.overlap/r.area}))}
 }
 function labelFace0515(o,i){return cubeInfo0514(o)?uvNames0514[i]:'Полигон '+(i+1)}
 function faceOptions0515(o){return o.faces.map((_,i)=>'<option value="'+i+'">'+safe(labelFace0515(o,i))+'</option>').join('')}
 function projectorVolumeDialog0515(o,pj=null,faceIndex=0){
  if(!volumeTarget0515(o))throw Error('Выбери UV-модель');
  const owner=project,cube=cubeInfo0514(o),max=1500-project.objects.length;
  modal(pj?'Наведение '+pj.name:'Проекторы · объёмная модель','<p class="note">'+safe(o.name)+' · '+o.faces.length+' граней · одна модель Designer</p><div class="field"><label>Грань / цель</label><select id="face0515">'+faceOptions0515(o)+'</select></div>'+(!pj&&cube?'<label><input id="allFaces0515" type="checkbox"> По одному проектору на каждую из 6 граней (включая низ)</label>':'')+'<div class="formgrid"><div><label>Расстояние от грани · м</label><input id="distance0515" type="number" step=".1" value="5"></div><div><label>Растр W · px</label><input id="width0515" type="number" value="'+(pj?.pxW||1920)+'"></div><div><label>Растр H · px</label><input id="height0515" type="number" value="'+(pj?.pxH||1200)+'"></div><div><label>Throw min</label><input id="min0515" type="number" step=".01" value="'+(lensLimits(pj||{})?.min??.1)+'"></div><div><label>Throw max</label><input id="max0515" type="number" step=".01" value="'+(lensLimits(pj||{})?.max??20)+'"></div></div><label><input id="reverse0515" type="checkbox"> С противоположной стороны нормали</label>'+(pj?'<label style="display:block"><input id="move0515" type="checkbox"> Переместить проектор и рассчитать Throw (иначе только Aim)</label>':'')+'<p class="note">Расстановка по нормали грани. Не моделирует подвес, яркость, препятствия вне модели или реальное сведение.</p><div id="calc0515" class="note"></div>',()=>{
   if(owner!==project||!owner.objects.includes(o)||pj&&!owner.objects.includes(pj))throw Error('Проект изменился');
   const i=Number($('#face0515').value),moving=!pj||$('#move0515').checked;
   if(pj&&pjTargets058(pj).some(t=>t.id!==o.id)&&!confirm('Заменить текущие цели '+pj.name+' на '+o.name+'?'))return false;
   if(!moving){const f=face0515(o,i);if(Math.hypot(...sub(f.center,pj.pos))<1e-6)throw Error('Цель совпадает с проектором');change(()=>{pj.aim=f.center;pj.targetIds058=[o.id]});say('Наведение '+pj.name+' → '+o.name+' / '+labelFace0515(o,i),'good');return}
   const indices=$('#allFaces0515')?.checked?[0,1,2,3,4,5]:[i],args=['distance','width','height','min','max'].map(k=>Number($('#'+k+'0515').value)),qs=indices.map(i=>createFacePJ0515(o,i,...args,$('#reverse0515').checked));if(!pj&&qs.length>max)throw Error('Лимит объектов');
   if(pj&&!confirm('Изменить положение, Aim и оптику '+pj.name+'? Ручной Warp не удаляется.'))return false;
   change(()=>{const ps=[];for(const q of qs){if(pj){Object.assign(pj,q);ps.push(pj)}else{const p=make('projector',nextName('projector'),{...q,lumens:20000,calibration:defaultCal()});project.objects.push(p);ps.push(p)}}selected=ps[0].id;projectionSelection=new Set(ps.map(p=>p.id))});say('Цель '+o.name+' · '+qs.length+' PJ','good')
  },pj?'Применить':'Создать проекторы');
  $('#face0515').value=String(Math.max(0,Math.min(o.faces.length-1,faceIndex)));
  function refresh(){try{const i=Number($('#face0515').value);if(pj&&!$('#move0515').checked){$('#calc0515').textContent='Aim XYZ: '+face0515(o,i).center.map(v=>fmt(v,2)).join(' / ');return}const q=createFacePJ0515(o,i,...['distance','width','height','min','max'].map(k=>Number($('#'+k+'0515').value)),$('#reverse0515').checked);$('#calc0515').textContent='Throw '+fmt(q.throw,3)+' · Aim XYZ '+q.aim.map(v=>fmt(v,2)).join(' / ')}catch(e){$('#calc0515').textContent=e.message}}
  for(const x of $$('#modalBody input,#modalBody select'))x.addEventListener('input',refresh);refresh()
 }
 function mediaLabel0515(a){
  const n=String(a.name),m=/^(.+)_UV_(mask|test|faces)_([a-z0-9]+)\.png$/i.exec(n);
  if(m)return m[1]+' · '+({mask:'UV маска',test:'UV тестовая карта',faces:'UV контент'}[m[2].toLowerCase()])+' · '+a.w+'×'+a.h+' · '+m[3].slice(0,4);
  if(/^mask_/i.test(n))return 'Маска · '+n.slice(5);
  return n
 }
 function isMask0515(a){return /(?:^mask_|_UV_mask_)/i.test(a.name)||project.objects.some(o=>o.opacityMask022?.id===a.id)}
 function mediaSelect0515(s,prevent=false,keep=null){
  if(!s)return;for(const el of s.options){const a=mediaAsset(el.value);if(!a)continue;el.textContent=mediaLabel0515(a);if(prevent&&isMask0515(a)&&a.id!==keep){el.disabled=true;el.textContent+=' (не контент)'}}
 }

 function projectorRay0515(pj,b,u,v){
  const hw=1/(2*pj.throw),hh=hw*pj.pxH/pj.pxW;
  return add(b.f,add(mul(b.r,hw*(2*u-1+2*pj.shiftX/100)),mul(b.u,hh*(1-2*v+2*pj.shiftY/100))))
 }
 function hitUV0515(h){const [a,b,c]=h.t.uv;return a.map((v,i)=>v*(1-h.u-h.v)+b[i]*h.u+c[i]*h.v)}
 function rasterVolume0515(pj,models){
  const b=projectorBasis(pj);if(!b)throw Error('Неверное наведение');
  const tris=[];for(const o of models){for(const t of triangles0515(o)){t.target=o.id;tris.push(t);if(tris.length>2000)throw Error('Лимит 2000 треугольников для 3D preview')}}
  if(!tris.length)throw Error('Нет граней');
  const maxPixels=Math.min(512*320,Math.floor(600000/tris.length)),aspect=pj.pxW/pj.pxH,w=Math.max(1,Math.min(512,Math.floor(Math.sqrt(maxPixels*aspect)))),h=Math.max(1,Math.min(512,Math.floor(maxPixels/w),Math.round(w/aspect)));
  const c=mediaCanvas(w,h),g=c.getContext('2d',{willReadFrequently:true}),img=g.createImageData(w,h),sources=new Map();
  for(const o of models){const source=objectMedia(o,true);if(!source)continue;const sw=Math.min(1024,source.width||source.naturalWidth),sh=Math.min(1024,source.height||source.naturalHeight);if(!sw||!sh)continue;const sc=mediaCanvas(sw,sh),sg=sc.getContext('2d',{willReadFrequently:true});sg.drawImage(source,0,0,sw,sh);sources.set(o.id,{w:sw,h:sh,d:sg.getImageData(0,0,sw,sh).data})}
  let count=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=(y*w+x)*4;img.data[k+3]=255;
   const ray=projectorRay0515(pj,b,(x+.5)/w,(y+.5)/h),hit=rayHit0515(pj.pos,ray,tris);
   if(!hit||dot(hit.t.n,ray)>=0)continue;
   count++;const s=sources.get(hit.t.target);
   if(!s){img.data[k]=img.data[k+1]=img.data[k+2]=75;continue}
   const [u,v]=hitUV0515(hit),ix=Math.max(0,Math.min(s.w-1,Math.floor(u*s.w))),iy=Math.max(0,Math.min(s.h-1,Math.floor((1-v)*s.h))),j=(iy*s.w+ix)*4;
   for(let a=0;a<3;a++)img.data[k+a]=Math.round(s.d[j+a]*s.d[j+3]/255)
  }
  g.putImageData(img,0,0);return {canvas:c,hitPercent:count*100/(w*h)}
 }
 function previewVolume0515(pj){
  const models=pjTargets058(pj).filter(t=>t.visible&&volumeTarget0515(t));if(!models.length){say('Назначь 3D модель проектору','warn');return}
  try{const r=rasterVolume0515(pj,models);modal('Растр 3D · '+pj.name,'<div id="raster3D0515"></div><p>Попадание лучей на назначенные модели: '+fmt(r.hitPercent,1)+'% растра.</p><p class="note">Чёрное — вне поверхности, серое — нет текстуры. Расчётный статический preview, без аппаратной коррекции, других объектов и фотометрии. Это не физический видеовыход.</p>',null,'Закрыть');r.canvas.style.cssText='display:block;width:100%;height:auto;max-height:420px;object-fit:contain;background:#000';$('#raster3D0515').append(r.canvas)}catch(e){say(e.message,'warn')}
 }

 function installVolume0515(){
  // 0519: preserve the installed D3 / Legacy camera convention; never alter UV or export coordinates.
  // The D3 comparison view intentionally reflects screen-right. Legacy is the unreflected UV inspection view.
  const oldAdd=$('#addPJ').onclick;
  $('#addPJ').onclick=()=>{const ts=project.objects.filter(projectionTarget0515);if(!ts.some(volumeTarget0515))return oldAdd();const initial=ts.find(x=>x.id===selected)||ts.find(x=>x.id===project.target)||ts[0];
   modal('Добавить проекторы · выбрать цель','<div class="field"><label>Экран / объёмная модель</label><select id="target0515">'+ts.map(o=>'<option value="'+safe(o.id)+'" '+(o===initial?'selected':'')+'>'+safe(o.name)+(volumeTarget0515(o)?' · 3D OBJ':' · плоскость')+'</option>').join('')+'</select></div><p class="note">Плоскость — сетка проекторов; 3D — наведение на грань модели.</p>',()=>{const t=ts.find(o=>o.id===$('#target0515').value);$('#modal').close();if(volumeTarget0515(t))projectorVolumeDialog0515(t);else{const old=selected;selected=t.id;try{oldAdd()}finally{selected=old}}return false},'Далее')};
  const oldEdit=editClip;editClip=function(tl,c){
   oldEdit.apply(this,arguments);const s=$('#clipAsset');if(!s)return;
   for(const e of $$('[data-clip-target]')){const o=project.objects.find(t=>t.id===e.dataset.clipTarget);if(!o||o.type==='projector'||!stageKind0517(o)){e.checked=false;e.closest('label')?.remove()}}
   const eligible=$$('[data-clip-target]');if(eligible.length===1&&!eligible[0].checked)eligible[0].checked=true;
   if(!eligible.length){$('#modalOK').disabled=true;say('Нужен экран или проекционная поверхность; проектор не является целью клипа','warn')}
   const preferred=!c?mediaAsset(project.objects.find(t=>t.id===eligible.find(e=>e.checked)?.dataset.clipTarget)?.mediaId):null;
   mediaSelect0515(s,true,c?.assetId);if(!c){const a=preferred&&!isMask0515(preferred)?preferred:mediaAssets().find(a=>!isMask0515(a));if(a)s.value=a.id;else{$('#modalOK').disabled=true;say('Добавь контент, а не только маски','warn')}}
  };
  const oldMap=renderMapping;renderMapping=function(){oldMap.apply(this,arguments);mediaSelect0515($('#mapAsset'))};
  const oldLibrary=mediaLibrary;mediaLibrary=function(){oldLibrary.apply(this,arguments);for(const row of $$('#modalBody .media-list')){const a=mediaAsset(row.querySelector('input')?.value),label=row.querySelector('span');if(a&&label)label.textContent=mediaLabel0515(a)}};
  const oldInspector=renderInspector;renderInspector=function(){oldInspector.apply(this,arguments);mediaSelect0515($('#objectMedia'));const o=obj(),el=$('#inspector');if(!el)return;
   if(o?.type==='projector'){const models=project.objects.filter(t=>t.visible&&volumeTarget0515(t));if(models.length){const d=document.createElement('div');d.innerHTML=block('3D Projection','<button id="aim3D0515" class="wide">Навести на грань 3D…</button><button id="preview3D0515" class="wide">Растр проектора · 3D preview</button>');el.prepend(d);$('#preview3D0515').onclick=()=>previewVolume0515(o);$('#aim3D0515').onclick=()=>{const choices=pjTargets058(o),initial=models.find(t=>choices.includes(t))||models[0];modal('Цель проектора · '+o.name,'<select id="aimModel0515" class="wide">'+models.map(t=>'<option value="'+safe(t.id)+'" '+(t===initial?'selected':'')+'>'+safe(t.name)+'</option>').join('')+'</select>',()=>{const t=models.find(t=>t.id===$('#aimModel0515').value);$('#modal').close();projectorVolumeDialog0515(t,o);return false},'Выбрать грань')}}}
   if(volumeTarget0515(o)){const d=document.createElement('div');d.innerHTML=block('Проекция на модель','<button id="new3DPJ0515" class="wide">Добавить проекторы на модель…</button><button id="study3D0515" class="wide">Рассчитать покрытие 3D…</button>'+(cubeInfo0514(o)?'<button id="uvFix0515" class="wide">UV в Designer: '+(cubeUVMode0520(o)==='mirror'?'D3 · исправлено':'исходная UV')+'</button>':''));el.prepend(d);
    $('#new3DPJ0515').onclick=()=>projectorVolumeDialog0515(o);
    $('#study3D0515').onclick=()=>studyVolume0515(o);
    if($('#uvFix0515'))$('#uvFix0515').onclick=()=>modal('Ориентация UV · Designer','<p>Для Cross / Atlas. По умолчанию коррекция U внутри каждой грани применяется в View: D3 и при экспорте в Designer. Legacy и UV Studio показывают исходную UV. XYZ, исходные медиа и UID не меняются. Для произвольных OBJ исходная UV сохраняется.</p><select id="uvFixMode0515"><option value="mirror" '+(cubeUVMode0520(o)==='mirror'?'selected':'')+'>D3 · коррекция U по граням</option><option value="normal" '+(cubeUVMode0520(o)==='normal'?'selected':'')+'>Исходная UV (без коррекции)</option></select><p class="note">Stage only + Repair reflected OBJ meshes. Потребуется переоткрытие Designer для регистрации нового OBJ.</p>',()=>{const mode=$('#uvFixMode0515').value;change(()=>o.uvExport0515=mode)},'Применить')
   }
  };
  const oldLoad=loadProject;loadProject=function(raw){const p=JSON.parse(raw),r=oldLoad(raw);for(const o of r.objects){const x=p.objects.find(x=>x.id===o.id);if(cubeInfo0514(o)&&['mirror','normal'].includes(x?.uvExport0515))o.uvExport0515=x.uvExport0515}return r};
  const studyPanel=$('.projmetrics025');if(studyPanel){const b=document.createElement('button');b.textContent='Выбрать цель 3D / покрытие…';b.className='wide';studyPanel.append(b);b.onclick=()=>{const ts=project.objects.filter(t=>t.visible&&volumeTarget0515(t));if(!ts.length){say('Добавь OBJ с UV или куб','warn');return}modal('Projection Study · 3D','<select id="studyModel0515" class="wide">'+ts.map(t=>'<option value="'+safe(t.id)+'" '+(t.id===selected?'selected':'')+'>'+safe(t.name)+'</option>').join('')+'</select><p>Покрытие рассчитывается по индивидуально назначенным проекторам.</p>',()=>{const t=ts.find(t=>t.id===$('#studyModel0515').value);$('#modal').close();studyVolume0515(t);return false},'Рассчитать')}}
 }
 function studyVolume0515(o){
  const ps=project.objects.filter(p=>p.type==='projector'&&p.visible&&pjTargets058(p).includes(o));if(!ps.length){say('Назначь проекторы на '+o.name,'warn');return}
  try{const r=coverage0515(o,ps);modal('Покрытие 3D · '+o.name,'<p>'+ps.length+' PJ · '+safe(ps.map(p=>p.name).join(', '))+'</p><p><b>Покрытие '+fmt(r.covered,1)+'% · нахлёст '+fmt(r.overlap,1)+'%</b></p><div style="max-height:300px;overflow:auto"><table class="listtable"><tr><th>Грань</th><th>Покрытие</th><th>2+ PJ</th></tr>'+r.faces.map(f=>'<tr><td>'+safe(labelFace0515(o,f.i))+'</td><td>'+fmt(f.covered,1)+'%</td><td>'+fmt(f.overlap,1)+'%</td></tr>').join('')+'</table></div><p class="note">Выборка 3 точки на треугольник, учитывает обратные стороны и самозатенение модели. Не учитывает другие объекты, яркость, отражения и реальные монтажные ограничения.</p>',null,'Закрыть')}catch(e){say(e.message,'warn')}
 }


 // 0517: a projection surface is Screen2, never LedScreen. Unmapped OBJ is local preview only.
 function modelRole0517(o){return o?.type==='model'?(o.mapped&&o.hasUV?(o.exportRole0517==='led'?'led':'surface'):'decoration'):null}
 function stageKind0517(o){if(o.type==='model'){const r=modelRole0517(o);return r==='decoration'?null:r}return ['ring','curve','mask','led'].includes(o.type)?'led':o.type==='surface'?'surface':o.type==='projector'?'projector':null}
 function projectionSurface0517(o){return !!o&&stageKind0517(o)==='surface'}
 function checkStageType0517(o,rows){
  const key=n=>String(n||'').replace(/\\/g,'/').split('/').pop().replace(/\.apx$/i,'').toLowerCase();
  const a=rows.filter(r=>key(r.name)===key(o.name));if(a.length===1&&stageKind0517(o)&&a[0].kind!==stageKind0517(o))throw Error('TYPE_CONFLICT: '+o.name+' — Designer '+a[0].kind+' / нужно '+stageKind0517(o)+'. Старый объект сохранён. Используй новый проект Designer или новое имя модели.');
 }
 function installRole0517(){
  const oldLoad=loadProject;loadProject=function(raw){const source=JSON.parse(raw),r=oldLoad(raw);for(const o of r.objects){if(o.type!=='model'||!o.mapped||!o.hasUV)continue;const a=source.objects.find(x=>x.id===o.id);o.exportRole0517=a?.exportRole0517==='led'?'led':'surface'}return r};
  const oldInspector=renderInspector;renderInspector=function(){oldInspector.apply(this,arguments);const o=obj();if(o?.type!=='model')return;const el=$('#inspector');if(!el)return;const role=modelRole0517(o),d=document.createElement('div');
   d.innerHTML=block('Назначение OBJ · Designer',role==='decoration'?'<p class="note">Декорация · локальный предпросмотр. Для проекции импортируй OBJ с полной UV-развёрткой.</p>':'<div class="field"><label>Тип объекта</label><select id="role0517"><option value="surface" '+(role==='surface'?'selected':'')+'>Проекционная поверхность (Screen2)</option><option value="led" '+(role==='led'?'selected':'')+'>LED-экран (LedScreen)</option></select></div><p class="note">Существующие ресурсы Designer автоматически не преобразуются.</p><button id="newName0517" class="wide">Новое имя для переноса…</button>');
   el.prepend(d);if(role==='decoration')return;
   $('#role0517').onchange=e=>{const r=e.target.value;if(r===role)return;if(r==='led'&&project.objects.some(p=>p.type==='projector'&&pjTargets058(p).includes(o))){say('Сначала убери привязки проекторов к этой модели','warn');e.target.value=role;return}if(!confirm('Сменить назначение '+o.name+'? Старый объект Designer не меняется.')){e.target.value=role;return}change(()=>o.exportRole0517=r)};
   $('#newName0517').onclick=()=>{const stem=o.name.slice(0,43)+(role==='surface'?'_PROJ':'_LED'),suggested=uniqueSurface054(stem);modal('Новое имя OBJ для переноса','<p class="note">Меняется только имя модели в локальном проекте; ID, контент и привязки остаются. В Designer будет создан новый ресурс. Старый ресурс, Mapping и слои не удаляются и не мигрируют автоматически. Для теста используй копию проекта Designer.</p><input class="wide" id="newNameValue0517" value="'+safe(suggested)+'">',()=>{const n=validSurfaceName054($('#newNameValue0517').value.trim());if(!confirm('Создать новое имя '+n+'? Старый ресурс Designer останется.'))return false;change(()=>o.name=n);say('Имя модели обновлено: '+n,'good')},'Переименовать')};
  };
 }


 // 0520: preserve the mirrored D3 engineering camera; compensate canonical cube UVs
 // only in the display mesh and the explicitly selected Designer export variant.
 // Never change saved UV coordinates, world geometry, picking, mapping masks or arbitrary OBJ islands.
 function cubeUVMode0520(o){return cubeInfo0514(o)?(o.uvExport0515==='normal'?'normal':'mirror'):null}
 function displayMesh0520(o,faces,d3View,contour){
  if(contour!==false||!d3View||cubeUVMode0520(o)!=='mirror')return faces;
  return faces.map(f=>{
   if(f.uv.length!==4||!f.uv.every(v=>v.length===2&&v.every(Number.isFinite)))throw Error('Invalid canonical cube UV face');
   const low=Math.min(...f.uv.map(v=>v[0])),high=Math.max(...f.uv.map(v=>v[0]));
   return {...f,uv:f.uv.map(([u,v])=>[low+high-u,v])};
  });
 }
 function installUVOrientation0520(){
  if(typeof disguiseView055!=='boolean'||typeof viewRight055!=='function'||typeof mesh!=='function'){
   console.warn('D3PB 0.5.20: installed editor lacks View D3; display UV unchanged');return;
  }
  const originalMesh=mesh;
  mesh=function(o,contour=true){return displayMesh0520(o,originalMesh.apply(this,arguments),disguiseView055,contour)};
  const b=$('#view055');if(b)b.title='View D3: координаты Designer, UV-ориентация кубов исправлена. Legacy: исходная развёртка. XYZ не меняются.';
  if(typeof draw==='function')draw();
 }

 // Register quit hooks even when an optional UI extension fails.
  window.d3pbNativeCanQuit051=()=>!exitSaving0512&&!exitBlock0512();
  window.d3pbNativeSave051=async()=>{
   try{return await verifiedSave0512()}
   catch(e){say('Выход остановлен: '+(e.message||String(e)),'warn');console.warn('Quit checkpoint',e);return false}
  };
 try{installProjectionView0510()}catch(e){console.error('Projection preview initialization',e)}
 try{installUV0514()}catch(e){console.error('UV studio initialization',e)}
 try{installVolume0515()}catch(e){console.error('Volume projection initialization',e)}
 try{installRole0517()}catch(e){console.error('OBJ role initialization',e)}
 try{installUVOrientation0520()}catch(e){console.error('Cube UV orientation initialization',e)}
 try{installObjAudit0521()}catch(e){console.error('OBJ audit initialization',e)}
 const toolsMenu080=$$('.menu024 > details').find(d=>d.querySelector('summary')?.textContent.trim()==='Tools');
 if(toolsMenu080){
  const check=document.createElement('button');check.type='button';check.textContent='Проверка проекта';
  check.onclick=()=>{toolsMenu080.open=false;openProductionSync080()};
  toolsMenu080.querySelector('.drop024').append(check)
 }
 try{nativeMenu051()}catch(e){console.error('Native menu initialization',e)}

 // Ice Calibration Studio 0.5.28. All planning coordinates are metres in the
 // surface's local XY plane; world position is derived once from Stage axes.
 function iceMath0528(){
  const eps=1e-7, add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,n)=>a.map(x=>x*n),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),dist=(a,b)=>Math.hypot(...sub(a,b)),round=x=>Math.round(x*1e8)/1e8,orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const area=p=>Math.abs(p.reduce((s,a,i)=>s+a[0]*p[(i+1)%p.length][1]-a[1]*p[(i+1)%p.length][0],0))/2;
  const centre=p=>p[0].map((_,i)=>p.reduce((s,a)=>s+a[i],0)/p.length);
  const inside=(p,q)=>p.length>=3&&p.every((a,i)=>orient(a,p[(i+1)%p.length],q)>=-eps*Math.max(1,dist(a,p[(i+1)%p.length])));
  function clean(p){return p.filter((a,i)=>dist(a,p[(i+p.length-1)%p.length])>eps)}
  function clip(p,f){
   if(!p.length)return [];const out=[];
   for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],fa=f(a),fb=f(b),ia=fa>=-eps,ib=fb>=-eps;if(ia)out.push(a);if(ia!==ib){const t=fa/(fa-fb);out.push(add(a,mul(sub(b,a),Math.min(1,Math.max(0,t)))))}}
   return clean(out)
  }
  function intersection(p,q){if(p.length<3||q.length<3)return [];let r=p;for(let i=0;i<q.length&&r.length;i++)r=clip(r,a=>orient(q[i],q[(i+1)%q.length],a));return r}
  function boundary(w,h,r,surface=false){
   if(![w,h,r].every(Number.isFinite)||r<0||(surface?(w<.001||h<.001||w>10000||h>10000||r>Math.min(w,h)/2):(w<.1||h<.1||w>500||h>500||r>=Math.min(w,h)/2)))throw Error('Ice dimensions / corner radius out of range');
   if(r<eps)return [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
   const p=[],n=Math.max(8,Math.min(64,Math.ceil(Math.PI*r/2/.25)));
   for(const [x,y,start] of [[w/2-r,-h/2+r,-90],[w/2-r,h/2-r,0],[-w/2+r,h/2-r,90],[-w/2+r,-h/2+r,180]])for(let i=0;i<=n;i++){const t=(start+90*i/n)*Math.PI/180;p.push([round(x+r*Math.cos(t)),round(y+r*Math.sin(t))])}
   return clean(p)
  }
  function world(f,p){return add(f.pos,add(mul(f.u,p[0]),mul(f.v,p[1])))}
  function raster(f,j,p){
   const d=sub(world(f,p),j.pos),z=dot(d,j.f),hw=z/(2*j.throw),hh=hw*j.pxH/j.pxW;
   if(z<=eps||!Number.isFinite(hw)||!Number.isFinite(hh)||hw<=eps||hh<=eps)return null;
   return [(dot(d,j.r)/hw-2*j.shiftX/100+1)/2,(1-dot(d,j.u)/hh+2*j.shiftY/100)/2]
  }
  function footprint(f,j,p,m=0){
   const d=p=>sub(world(f,p),j.pos),z=p=>dot(d(p),j.f),a=1/(2*j.throw),b=a*j.pxH/j.pxW,sx=2*j.shiftX/100,sy=2*j.shiftY/100;
   let q=clip(p,p=>z(p)-eps);
   for(const fun of [p=>dot(d(p),j.r)-z(p)*a*(sx-1+2*m),p=>z(p)*a*(sx+1-2*m)-dot(d(p),j.r),p=>dot(d(p),j.u)-z(p)*b*(sy-1+2*m),p=>z(p)*b*(sy+1-2*m)-dot(d(p),j.u)])q=clip(q,fun);
   return q
  }
  function hull(p){
   const a=p.slice().sort((x,y)=>x[0]-y[0]||x[1]-y[1]);if(a.length<3)return a;const l=[],u=[];
   for(const x of a){while(l.length>1&&orient(l[l.length-2],l[l.length-1],x)<=eps)l.pop();l.push(x)}
   for(const x of a.slice().reverse()){while(u.length>1&&orient(u[u.length-2],u[u.length-1],x)<=eps)u.pop();u.push(x)}
   return l.slice(0,-1).concat(u.slice(0,-1))
  }
  function triangulate(poly,points,w,h){
   const v=poly.map(p=>p.slice()),faces=[],c=centre(poly),ci=v.length;v.push(c);
   for(let i=0;i<poly.length;i++)faces.push([i,(i+1)%poly.length,ci]);
   const face=(a,b,c)=>{const s=orient(v[a],v[b],v[c]);return Math.abs(s)<=eps?null:s>0?[a,b,c]:[b,a,c]};
   for(const p of points){
    if(!inside(poly,p))throw Error('Point outside ice');
    if(v.some(q=>dist(p,q)<1e-6))continue;
    const matched=[];for(let i=0;i<faces.length;i++){const t=faces[i];if(t.every((a,k)=>orient(v[a],v[t[(k+1)%3]],p)>=-eps*Math.max(1,dist(v[a],v[t[(k+1)%3]]))))matched.push(i)}
    if(!matched.length)throw Error('Cannot insert calibration vertex');
    const k=v.length;v.push(p.slice());
    for(const i of matched.reverse()){const t=faces[i];faces.splice(i,1);for(let n=0;n<3;n++){const q=face(t[n],t[(n+1)%3],k);if(q)faces.push(q)}}
   }
   const total=faces.reduce((s,f)=>s+Math.abs(orient(...f.map(i=>v[i])))/2,0);
   if(Math.abs(total-area(poly))>Math.max(1e-5,area(poly)*1e-7))throw Error('Mesh area mismatch');
   return {vertices:v.map(p=>[p[0],p[1],0]),uvs:v.map(p=>[p[0]/w+.5,p[1]/h+.5]),faces:faces.map(t=>t.map(i=>[i,i])),hasUV:true,mapped:true}
  }
  function measure(a,b,da,db,side){
   if(![...a,...b,da,db].every(Number.isFinite)||da<0||db<0||![1,-1].includes(side))throw Error('Invalid measurement');
   const d=dist(a,b);if(d<eps||da+db<d-1e-6||Math.abs(da-db)>d+1e-6)throw Error('Distances do not intersect');
   const x=(da*da-db*db+d*d)/(2*d),y2=da*da-x*x;
   if(y2<-1e-5)throw Error('Invalid triangle');
   const u=mul(sub(b,a),1/d),v=[-u[1],u[0]];return add(a,add(mul(u,x),mul(v,side*Math.sqrt(Math.max(0,y2)))))
  }
  function plan(f,ps,cfg,manual=[],excluded=[]){
   const {w,h,radius,margin,count,spacing}=cfg;
   if(![margin,count,spacing].every(Number.isFinite)||margin<0||margin>.2||count<4||count>15||spacing<.2||spacing>10||ps.length>64||manual.length>300||ps.some(j=>!Number.isFinite(j.throw)||j.throw<=0||j.pxW<=0||j.pxH<=0))throw Error('Invalid calibration settings');
   const poly=boundary(w,h,radius),foot=ps.map(j=>footprint(f,j,poly)),safe=ps.map(j=>footprint(f,j,poly,margin)),cand=[],selected=[];
   const names=ps.map(j=>j.name),tag=p=>ps.map((j,i)=>{const uv=raster(f,j,p);return uv&&uv.every(x=>x>=margin-1e-8&&x<=1-margin+1e-8)?i:-1}).filter(i=>i>=0);
   const edge=p=>poly.some((a,i)=>{const b=poly[(i+1)%poly.length];return Math.abs(orient(a,b,p))<=1e-5&&dot(sub(p,a),sub(p,b))<=eps});
   const push=(p,kind='candidate')=>{if(!inside(poly,p)||kind!=='manual'&&excluded.some(q=>dist(q,p)<Math.max(.05,spacing*.15))||cand.some(q=>dist(q.p,p)<1e-5))return;const ids=tag(p);if(ids.length||kind==='manual')cand.push({p:p.map(round),ids,edge:edge(p),manual:kind==='manual'})};
   // Candidate pool follows the physical boundary and exact frustum intersections.
   for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],n=Math.max(1,Math.ceil(dist(a,b)/spacing));for(let k=0;k<n;k++)push(add(a,mul(sub(b,a),k/n)))}
   const seed=q=>{if(q.length<3||area(q)<1e-6)return;const c=centre(q);push(c);for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];push(a);push(mul(add(a,b),.5));push(add(c,mul(sub(a,c),.86)))}};
   for(const q of safe)seed(q);
   const pairs=[];
   for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){const q=intersection(safe[i],safe[j]);if(q.length>=3&&area(q)>Math.max(.0001,w*h*1e-7)){pairs.push({i,j,q,area:area(q)});seed(q)}}
   const nx=Math.min(120,Math.ceil(w/spacing)),ny=Math.min(80,Math.ceil(h/spacing));
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)push([-w/2+(i+.5)*w/nx,-h/2+(j+.5)*h/ny]);
   for(const p of manual){if(!inside(poly,p))throw Error('Measured point outside ice');push(p,'manual');const q=cand.find(q=>dist(q.p,p)<1e-5);if(q)q.manual=true}
   const minSep=Math.max(.02,Math.min(w,h)*.006);
   const valid=(c,rows)=>!selected.includes(c)&&selected.every(q=>dist(c.p,q.p)>minSep)&&rows.every(q=>dist(c.p,q.p)>minSep);
   const select=c=>{if(c&&!selected.includes(c))selected.push(c)};
   for(const c of cand.filter(c=>c.manual))select(c);
   const forPJ=i=>selected.filter(c=>c.ids.includes(i));
   // Boundary anchoring: take up to two spaced boundary points for each projector.
   for(let i=0;i<ps.length;i++){const rows=()=>forPJ(i).filter(c=>c.edge),pool=cand.filter(c=>c.edge&&c.ids.includes(i));while(rows().length<2){const r=rows(),opts=pool.filter(c=>valid(c,r));if(!opts.length)break;opts.sort((a,b)=>(r.length?dist(b.p,r[0].p)-dist(a.p,r[0].p):b.ids.length-a.ids.length));select(opts[0])}}
   // Shared seams first; exact intersections also catch narrow overlaps missed by a coarse grid.
   for(const pair of pairs.sort((a,b)=>b.area-a.area)){const rows=()=>selected.filter(c=>c.ids.includes(pair.i)&&c.ids.includes(pair.j));while(rows().length<2){const r=rows(),opts=cand.filter(c=>c.ids.includes(pair.i)&&c.ids.includes(pair.j)&&valid(c,r));if(!opts.length)break;opts.sort((a,b)=>(r.length?dist(b.p,r[0].p)-dist(a.p,r[0].p):b.ids.length-a.ids.length));select(opts[0])}}
   for(let pass=0;pass<count;pass++)for(let i=0;i<ps.length;i++){
    const r=forPJ(i);if(r.length>=count)continue;const opts=cand.filter(c=>c.ids.includes(i)&&valid(c,r));if(!opts.length)continue;
    const score=c=>{const span=r.length?Math.min(...r.map(q=>dist(q.p,c.p))):Math.max(w,h)/4;return span*(1+.15*c.ids.filter(j=>forPJ(j).length<count).length)+Math.sqrt(area(hull([...r.map(q=>q.p),c.p]))||0)*.15};
    let best=opts[0],val=score(best);for(const c of opts.slice(1)){const v=score(c);if(v>val){best=c;val=v}}select(best)
   }
   // Independent control points are not sent as lineup points.
   const controls=[];
   for(const {i,j,q} of pairs){if(controls.some(c=>c.ids.includes(i)&&c.ids.includes(j)))continue;const r=selected.filter(c=>c.ids.includes(i)||c.ids.includes(j)),opts=cand.filter(c=>c.ids.includes(i)&&c.ids.includes(j)&&valid(c,r)&&controls.every(q=>dist(c.p,q.p)>minSep));opts.sort((a,b)=>Math.min(...r.map(x=>dist(b.p,x.p)),Math.max(w,h))-Math.min(...r.map(x=>dist(a.p,x.p)),Math.max(w,h)));if(opts[0])controls.push(opts[0])}
   for(let i=0;i<ps.length;i++){if(controls.some(c=>c.ids.includes(i)))continue;const r=forPJ(i),opts=cand.filter(c=>c.ids.includes(i)&&valid(c,r)&&controls.every(q=>dist(c.p,q.p)>minSep));opts.sort((a,b)=>{const score=c=>Math.min(...r.map(q=>dist(q.p,c.p)),Math.max(w,h))*(1+.1*c.ids.length);return score(b)-score(a)});if(opts[0])controls.push(opts[0])}
   const ids=(c,i,role)=>({id:(role==='control'?'C':'P')+String(i+1).padStart(3,'0'),local:c.p,world:world(f,c.p).map(round),projectors:c.ids.map(k=>names[k]),kind:role==='control'?'control':c.edge?'edge':c.ids.length>1?'shared':c.manual?'measured':'internal',manual:c.manual});
   const points=selected.map((c,i)=>ids(c,i,'lineup')),checks=controls.map((c,i)=>ids(c,i,'control'));
   const stats=ps.map((j,i)=>{const r=forPJ(i),a=area(safe[i]),span=a?Math.min(1,area(hull(r.map(c=>c.p)))/a):0,edgeCount=r.filter(c=>c.edge).length;return {name:j.name,id:j.id,count:r.length,edge:edgeCount,shared:r.filter(c=>c.ids.length>1).length,span,area:area(foot[i]),control:controls.filter(c=>c.ids.includes(i)).length,warning:r.length<count||span<.35?'Insufficient points / spread':!edgeCount&&foot[i].some(edge)?(safe[i].some(edge)?'Нет доступной краевой точки с учётом исключений и интервала':'Край вне безопасной зоны растра'):''}});
   const neighbours=ps.map((j,i)=>({name:j.name,id:j.id,include:ps.filter((k,l)=>l!==i&&area(intersection(foot[i],foot[l]))>1e-5).map(k=>k.name)}));
   const seams=pairs.map(({i,j,area:a})=>({a:names[i],b:names[j],area:a,points:points.filter(p=>p.projectors.includes(names[i])&&p.projectors.includes(names[j])).map(p=>p.id),checks:checks.filter(p=>p.projectors.includes(names[i])&&p.projectors.includes(names[j])).map(p=>p.id)}));
   let covered=0,total=0;for(let x=0;x<100;x++)for(let y=0;y<50;y++){const p=[(x+.5)*w/100-w/2,(y+.5)*h/50-h/2];if(inside(poly,p)){total++;if(foot.some(q=>inside(q,p)))covered++}}
   return {cfg,frame:f,poly,foot,safe,points,checks,stats,neighbours,seams,coverage:total?covered/total:0,geometry:triangulate(poly,[...points,...checks].map(x=>x.local),w,h)}
  }
  function obj(g){return ['# D3PB Ice Calibration Studio: local XY metres, local +Z normal','# Apply Stage position / rotation from accompanying JSON',...g.vertices.map(v=>'v '+v.map(x=>x.toFixed(8)).join(' ')),...g.uvs.map(v=>'vt '+v.map(x=>x.toFixed(8)).join(' ')),...g.faces.map(f=>'f '+f.map(([a,b])=>(a+1)+'/'+(b+1)).join(' '))].join('\n')+'\n'}
  return {area,inside,boundary,world,raster,footprint,intersection,triangulate,measure,plan,obj,dist}
 }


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


 // Analytic perpendicular grid with optical and QuickCal safety constraints.
 // No changes to the project until the preview is accepted.
 function iceLayout0529(ps,cfg,opt){
  const n=ps.length,{w,h,margin}=cfg,aspect=ps[0]?.pxW/ps[0]?.pxH;
  if(!n||n>64||![w,h,margin,aspect,opt.overlap].every(Number.isFinite)||w<=0||h<=0||margin<0||margin>.2||aspect<=0||opt.overlap<0||opt.overlap>.45||ps.some(p=>!Number.isFinite(p.throw)||p.throw<.1||p.throw>20||Math.abs(p.pxW/p.pxH-aspect)>1e-5))throw Error('Auto Layout: проверь размеры, оптику и одинаковые пропорции растров (до 64 PJ).');
  if(!['auto','landscape','portrait'].includes(opt.orientation)||!['height','throw'].includes(opt.mode))throw Error('Invalid layout mode');
  if(opt.mode==='height'&&(!Number.isFinite(opt.height)||opt.height<.1||opt.height>500))throw Error('Высота от поверхности: 0,1–500 м');
  const pad=margin+.003,overlap=Math.max(opt.overlap,n>1?2*pad+.02:0);
  if(overlap>.45)throw Error('Уменьши Raster safety margin');
  const choices=opt.cols?[opt.cols]:Array.from({length:n},(_,i)=>i+1).filter(c=>n%c===0),plans=[];
  const limits=ps.map(p=>p.profile&&Number.isFinite(p.profile.min)&&Number.isFinite(p.profile.max)&&p.profile.min>=.1&&p.profile.max<=20&&p.profile.min<=p.throw&&p.throw<=p.profile.max?[p.profile.min,p.profile.max]:[p.throw,p.throw]);
  const lo=Math.max(...limits.map(x=>x[0])),hi=Math.min(...limits.map(x=>x[1]));
  if(opt.mode==='height'&&opt.zoom&&lo>hi+1e-9)throw Error('Нет общего диапазона Throw для выбранных объективов. Выключи Zoom.');
  for(const c of choices){
   if(!Number.isInteger(c)||c<1||c>n||n%c)continue;
   const r=n/c,fx=c-(c-1)*overlap-2*pad,fy=r-(r-1)*overlap-2*pad;
   for(const portrait of opt.orientation==='auto'?[false,true]:[opt.orientation==='portrait']){
    const a=portrait?1/aspect:aspect;
    const targetW=Math.max(w/fx,h/fy*a),targetH=targetW/a,need=portrait?targetH:targetW;
    let native=need,throws=ps.map(p=>p.throw),heights;
    if(opt.mode==='height'){
     if(opt.zoom){const t=Math.max(lo,Math.min(hi,opt.height/need));throws=ps.map(()=>t)}
     native=opt.height/Math.max(...throws);heights=ps.map(()=>opt.height);
    }else heights=throws.map(t=>t*native);
    if(heights.some(x=>x<.1||x>500))continue;
    const tw=portrait?native/aspect:native,th=tw/a;
    const safeW=tw*fx,safeH=th*fy,covered=Math.min(1,safeW/w)*Math.min(1,safeH/h);
    // Largest optical frame, not just the conservative smallest tile.
    const maxNative=Math.max(...heights.map((d,i)=>d/throws[i])),maxW=portrait?maxNative/aspect:maxNative,maxH=maxW/a;
    const gw=(c-1)*tw*(1-overlap)+maxW,gh=(r-1)*th*(1-overlap)+maxH;
    const spill=gw*gh/(w*h)-1,score=covered*1e6-Math.max(0,spill)*100-Math.abs(gw/w-gh/h);
    const units=ps.map((p,i)=>({x:(i%c-(c-1)/2)*tw*(1-overlap),y:((r-1)/2-Math.floor(i/c))*th*(1-overlap),height:heights[i],throw:throws[i]}));
    plans.push({c,r,portrait,tw,th,safeW,safeH,gw,gh,overlap,covered,score,units})
   }
  }
  if(!plans.length)throw Error('Нет допустимой сетки. Проверь число колонок и высоту.');
  return plans.sort((a,b)=>b.score-a.score)[0]
 }
 function iceLayoutObjects0529(ps,cfg,frame,opt){
  const p={t:{pos:frame.pos},u:frame.u,v:frame.v,n:cross(frame.u,frame.v),w:cfg.w,h:cfg.h},layout=iceLayout0529(ps,cfg,opt);
  const result=ps.map((o,i)=>{const a=layout.units[i],aim=iceM0528.world(frame,[a.x,a.y]),pos=add(aim,[0,a.height,0]),q={...o,pos,aim,throw:a.throw,shiftX:0,shiftY:0};q.roll=rollForPlane(q,p,layout.portrait);return q});
  return {...layout,result}
 }
 function iceLayoutCoverage0529(p){
  let n=0,raw=0,safeCount=0,overlap=0;
  for(let i=0;i<160;i++)for(let j=0;j<80;j++){const v=[p.cfg.w*((i+.5)/160-.5),p.cfg.h*((j+.5)/80-.5)];if(!iceM0528.inside(p.poly,v))continue;n++;
   const r=p.foot.filter(x=>iceM0528.inside(x,v)).length,s=p.safe.filter(x=>iceM0528.inside(x,v)).length;raw+=Number(r>0);safeCount+=Number(s>0);overlap+=Number(r>1)}
  // Sample the perimeter separately, including the actual corner vertices.
  let edge=0,good=0;
  for(let i=0;i<p.poly.length;i++){const a=p.poly[i],b=p.poly[(i+1)%p.poly.length],n=Math.max(1,Math.ceil(iceM0528.dist(a,b)/.15));for(let k=0;k<n;k++){const v=a.map((x,j)=>x+(b[j]-x)*k/n);edge++;good+=Number(p.safe.some(x=>iceM0528.inside(x,v)))}}
  return {raw:n?raw/n:0,safe:n?safeCount/n:0,overlap:n?overlap/n:0,edge:edge?good/edge:0}
 }


 // One planar outline for Stage, picking and calibration. Triangulate for OBJ / Designer.
 const surfaceCache101=new WeakMap(),baseMesh101=mesh;
 function rounded101(o){
  if(o.type!=='surface'||!o.cornerRadius)return null;
  const r=surfaceRadius101(o),w=o.width,h=o.height;
  if(r<1e-7)return null;
  const cached=surfaceCache101.get(o);
  if(cached&&cached.w===w&&cached.h===h&&cached.r===r)return cached;
  const outline=iceM0528.boundary(w,h,r,true),model=iceM0528.triangulate(outline,[],w,h);
  const display=[{v:model.vertices.slice(0,outline.length),uv:model.uvs.slice(0,outline.length)}];
  const triangles=model.faces.map(f=>({v:f.map(([i])=>model.vertices[i]),uv:f.map(([,j])=>model.uvs[j])}));
  const entry={w,h,r,model,display,triangles};
  surfaceCache101.set(o,entry);
  return entry;
 }
 mesh=function(o,contour=true){
  const shape=rounded101(o);
  return shape?(contour?shape.triangles:shape.display):baseMesh101.apply(this,arguments);
 };

 // Ice Calibration Studio integration. Planning has no side effects until Commit.
 const iceM0528=iceMath0528();
 function iceName0528(n){return String(n).replace(/[^A-Za-z0-9_-]/g,'_').replace(/^[^A-Za-z0-9]+/,'').slice(0,60)||'ICE'}

 function iceDesign0531(o){return !!(o&&o.type==='model'&&project.ice0528?.surfaceId===o.id)}
 function iceRotation0531(o){
  if(!iceDesign0531(o))return o.rot.slice();
  const [x,y,z]=o.rot;if(Math.abs(Math.abs(x)-90)>1e-6||Math.abs(y)>1e-6||Math.abs(z)>1e-6)throw Error('Ice rotation: automatic transfer currently supports X ±90°, Y/Z 0°. Other orientations require world-vertex verification.');
  return [-x,0,0]
 }

 function iceFrame0528(o){return {pos:o.pos.slice(),u:rotate([1,0,0],o.rot),v:rotate([0,1,0],o.rot)}}
 function iceEligible0528(o){return o.visible&&(o.type==='surface'||o.type==='model'&&project.ice0528?.surfaceId===o.id)&&Math.abs(rotate([0,0,1],o.rot)[1])>.99999}
 function icePJs0528(o){return project.objects.filter(p=>p.visible&&p.type==='projector'&&(Array.isArray(p.targetIds058)?p.targetIds058.includes(o.id):project.target===o.id))}
 function iceInput0528(o){
  if(!o||!iceEligible0528(o))throw Error('Выбери горизонтальную проекционную поверхность.');
  const wh=o.type==='model'?[project.ice0528.cfg.w,project.ice0528.cfg.h]:dimensions(o).map(n=>n*o.scale);
  if(!wh.every(n=>Number.isFinite(n)&&n>=.1&&n<=500))throw Error('Некорректные размеры льда');
  const ps=icePJs0528(o).map(p=>{const b=projectorBasis(p);if(!b)throw Error('Не настроено наведение '+p.name);return {id:p.id,name:p.name,pos:p.pos.slice(),aim:p.aim.slice(),f:b.f,r:b.r,u:b.u,throw:p.throw,shiftX:p.shiftX||0,shiftY:p.shiftY||0,roll:p.roll||0,pxW:p.pxW,pxH:p.pxH,targets:p.targetIds058||[o.id]}});
  if(new Set(ps.map(p=>p.name.toLowerCase())).size!==ps.length)throw Error('Повторяющиеся имена проекторов');
  return {o,wh,frame:iceFrame0528(o),ps}
 }
 function iceSignature0528(o){const i=iceInput0528(o);return JSON.stringify([o.id,o.name,i.wh,o.pos,o.rot,o.scale,resolution(o),i.ps.map(p=>[p.id,p.name,p.pos,p.aim,p.throw,p.shiftX,p.shiftY,p.roll,p.pxW,p.pxH,p.targets])])}
 function iceLocked0528(o){const a=project.ice0528,u=project.universalCal090;return !!(o&&(a?.locked&&(o.id===a.surfaceId||a.result.stats.some(s=>s.id===o.id))||u?.locks?.length&&(u.locks.includes(o.id)||u.target===o.id)))}
 workspaceUI080.isCalibrationLocked=iceLocked0528;
 function iceCurrent0528(){
  const a=project.ice0528;if(!a)throw Error('Сначала сохрани калибровочный план.');
  const o=project.objects.find(o=>o.id===a.surfaceId);
  if(!o||o.type!=='model'||o.scale!==1||iceSignature0528(o)!==a.signature||JSON.stringify([o.vertices,o.uvs,o.faces])!==JSON.stringify([a.result.geometry.vertices,a.result.geometry.uvs,a.result.geometry.faces]))throw Error('Проектная геометрия изменилась. План устарел; не отправляй точки/Blend.');
  return {a,o}
 }


 function iceFeedAllocation0532(cfg,group,tiles,surfaceId){
  if(cfg.split)throw Error('Для этой раскладки выключи внешний разделитель. Каждый проектор занимает отдельный выход.');
  if(![cfg.count,cfg.outputs,cfg.width,cfg.height].every(n=>Number.isSafeInteger(n)&&n>0)||!group.length)throw Error('Настрой серверы / растр в Feed workspace');
  const ids=new Set(group.map(p=>p.id));if(ids.size!==group.length)throw Error('Duplicate projector ID');
  const keep=tiles.filter(t=>!ids.has(t.id)&&t.id!==surfaceId),taken=new Set(keep.filter(t=>t.out!==null).map(t=>t.out)),free=Array.from({length:cfg.count*cfg.outputs},(_,i)=>i).filter(i=>!taken.has(i));
  if(free.length<group.length)throw Error('Не хватает выделенных выходов: нужно '+group.length+', свободно '+free.length+'. Увеличь количество серверов/выходов.');
  const ordered=group.slice().sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true,sensitivity:'base'}));
  // Reserve exact native matches first, then use unconfigured outputs.
  const available=new Set(free),assigned=new Map();
  for(const p of ordered){
   if(![p.pxW,p.pxH].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Растр '+p.name);
   const out=free.find(i=>available.has(i)&&cfg.rasters?.[i]?.[0]===p.pxW&&cfg.rasters[i][1]===p.pxH);
   if(out!==undefined){assigned.set(p.id,out);available.delete(out)}
  }
  const assignments=ordered.map(p=>{
   let out=assigned.get(p.id);
   if(out===undefined&&p.pxW<=cfg.width&&p.pxH<=cfg.height)out=free.find(i=>available.has(i)&&!cfg.rasters?.[i]);
   if(out===undefined)throw Error('Нет свободного выхода с растром '+p.pxW+'×'+p.pxH+' для '+p.name);
   available.delete(out);
   return {id:p.id,name:p.name,w:p.pxW,h:p.pxH,out,server:Math.floor(out/cfg.outputs)+1,output:out%cfg.outputs+1}
  });
  return {keep,assignments};
 }

 function iceMapPrefs0532(v={}){return {angle:[0,90,180,270].includes(Number(v.angle))?Number(v.angle):0,mx:v.mx===true,my:v.my===true}}
 function iceMapTransform0532(p,angle=0,mx=false,my=false){const a=angle===90?[p[1],-p[0]]:angle===180?[-p[0],-p[1]]:angle===270?[-p[1],p[0]]:p;return [a[0]*(mx?-1:1),a[1]*(my?-1:1)]}
 function iceEdgeDistances0532(a,t){const [x,y]=t.local,w=a.cfg.w/2,h=a.cfg.h/2;return [x+w,w-x,y+h,h-y]}
 function iceLineupProgress0532(stats,points,refs,audit){
  return stats.map(s=>{const r=audit?.projectors?.filter(x=>String(x.name).toLowerCase()===s.name.toLowerCase()&&!x.error)||[],pts=points.filter(t=>t.projectors.includes(s.name)),ids=pts.map(t=>refs?.find(q=>q.name.toLowerCase().endsWith('_'+t.id.toLowerCase()))?.uid);
   const known=r.length===1&&ids.every(Boolean)&&Array.isArray(r[0].points);return {name:s.name,total:pts.length,done:known?ids.filter(id=>r[0].points.some(q=>q.uid===id&&q.poses===1&&Array.isArray(q.pixel)&&q.pixel.length===2&&q.pixel.every(Number.isFinite))).length:null}
  })
 }

 function iceCSV0528(a){
  const quote=s=>'"'+String(s??'').replace(/"/g,'""')+'"',A=[-a.cfg.w/2,0],B=[a.cfg.w/2,0];
  return '\ufeff'+[['ID','Type','Local X (m)','Local Y (m)','World X (m)','World Y (m)','World Z (m)','A distance (m)','B distance (m)','From A end plane (m)','From B end plane (m)','From local -Y side plane (m)','From local +Y side plane (m)','Projectors'],...[...a.points,...a.checks].map(t=>[t.id,t.kind,...t.local.map(x=>x.toFixed(3)),...t.world.map(x=>x.toFixed(3)),iceM0528.dist(t.local,A).toFixed(3),iceM0528.dist(t.local,B).toFixed(3),...iceEdgeDistances0532(a,t).map(x=>x.toFixed(3)),t.projectors.join('; ')])].map(r=>r.map(quote).join(',')).join('\r\n')
 }

 function iceSVG0528(a,labels=true,angle=0,filter='',mx=false,my=false){
  angle=[0,90,180,270].includes(Number(angle))?Number(angle):0;
  const rot=p=>iceMapTransform0532(p,angle,mx,my);
  const w=angle%180?a.cfg.h:a.cfg.w,h=angle%180?a.cfg.w:a.cfg.h,W=1000,H=Math.max(360,Math.round(880*h/w)+150),s=Math.min(880/w,(H-130)/h),x=p=>500+rot(p)[0]*s,y=p=>H/2-rot(p)[1]*s,points=p=>p.map(t=>x(t).toFixed(2)+','+y(t).toFixed(2)).join(' ');
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;background:#fff;color:#15232c"><polygon points="'+points(a.poly)+'" fill="#eaf4fb" stroke="#1b374a" stroke-width="2"/>';
  a.foot.forEach((p,i)=>{if(p.length<3)return;const cx=p.reduce((n,t)=>n+t[0],0)/p.length,cy=p.reduce((n,t)=>n+t[1],0)/p.length,name=a.stats[i].name,focus=!filter||name===filter;svg+='<polygon points="'+points(p)+'" fill="'+(filter&&focus?'#e7a44d':'#3c8ac8')+'" fill-opacity="'+(filter&&focus?.22:focus?.08:.025)+'" stroke="'+(filter&&focus?'#b16a18':'#4689b4')+'" stroke-opacity="'+(focus?1:.25)+'" stroke-width="'+(filter&&focus?2.5:1)+'"/><text x="'+x([cx,cy])+'" y="'+y([cx,cy])+'" font-size="12" text-anchor="middle" fill="#355266" opacity="'+(focus?1:.35)+'">'+safe(name)+'</text>'});
  const A=[-a.cfg.w/2,0],B=[a.cfg.w/2,0];
  svg+='<path d="M'+x(A)+' '+y(A)+' L'+x(B)+' '+y(B)+'" stroke="#59768a" stroke-dasharray="4 5"/>';
  for(const [name,p,dir] of [['A',A,-1],['B',B,1]]){const q=rot([dir,0]);svg+='<text x="'+(x(p)+q[0]*20)+'" y="'+(y(p)-q[1]*20+4)+'" text-anchor="middle" font-size="17" font-weight="bold" fill="#182c3a">'+name+'</text>'}
  for(const t of [...a.points,...a.checks]){if(filter&&!t.projectors.includes(filter))continue;const color=t.kind==='control'?'#23874f':t.projectors.length>1?'#e57c19':t.kind==='edge'?'#c73e49':'#235ca2';svg+='<circle cx="'+x(t.local)+'" cy="'+y(t.local)+'" r="'+(t.kind==='control'?3:4)+'" fill="'+color+'" stroke="#fff" stroke-width=".8"><title>'+safe(t.id+' '+t.projectors.join(', '))+'</title></circle>';if(labels)svg+='<text x="'+(x(t.local)+4)+'" y="'+(y(t.local)-5)+'" font-size="10" fill="#0c2536">'+safe(t.id)+'</text>'}
  // Project world axes onto the actual surface's local plane, then rotate the drawing.
  const f=a.frame,ax=75,ay=H-47;
  if(f&&Array.isArray(f.u)&&Array.isArray(f.v)){
   for(const [name,index,color] of [['+X',0,'#b53535'],['+Z',2,'#295ca9']]){const v=rot([f.u[index],f.v[index]]),len=Math.hypot(...v);if(len<.1)continue;const dx=v[0]/len*26,dy=-v[1]/len*26;svg+='<path d="M'+ax+' '+ay+' l'+dx+' '+dy+'" stroke="'+color+'" stroke-width="2.5"/><text x="'+(ax+dx*1.35)+'" y="'+(ay+dy*1.35+4)+'" font-size="13" text-anchor="middle" fill="'+color+'">'+name+'</text>'}
  }
  svg+='<text x="500" y="24" font-size="15" text-anchor="middle">'+a.cfg.w.toFixed(3)+' × '+a.cfg.h.toFixed(3)+' m · R '+a.cfg.radius+' m · ' +angle+'°'+(mx?' · Mirror X':'')+(my?' · Mirror Y':'')+(filter?' · '+safe(filter):'')+'</text><text x="500" y="'+(H-15)+'" font-size="12" text-anchor="middle">P: lineup · C: independent check · orange: shared · red: edge · A/B: tape baseline</text></svg>';return svg
 }
 function iceMapHTML0528(a,n,angle=0,mx=false,my=false){
  const rows=[...a.points,...a.checks].map(t=>'<tr><td>'+safe(t.id)+'</td><td>'+safe(t.kind)+'</td><td>'+t.local[0].toFixed(3)+'</td><td>'+t.local[1].toFixed(3)+'</td><td>'+t.world.map(x=>x.toFixed(3)).join(' / ')+'</td><td>'+iceM0528.dist(t.local,[-a.cfg.w/2,0]).toFixed(3)+'</td><td>'+iceM0528.dist(t.local,[a.cfg.w/2,0]).toFixed(3)+'</td>'+iceEdgeDistances0532(a,t).map(v=>'<td>'+v.toFixed(3)+'</td>').join('')+'<td>'+safe(t.projectors.join(', '))+'</td></tr>').join('');
  return '<!doctype html><meta charset="utf-8"><title>Ice marker plan</title><style>body{font:14px Arial;margin:24px;color:#18303e}table{border-collapse:collapse;width:100%}td,th{padding:5px;border:1px solid #abb8bf;text-align:left}h2{break-before:page}tr{break-inside:avoid}@media print{body{margin:8mm}button{display:none}}@page{size:landscape}</style><button onclick="window.print()">Print / Save PDF</button><h1>'+safe(n)+' — Ice Calibration</h1><p>Проверь фактический контур льда и длину базовой линии A–B = '+a.cfg.w.toFixed(3)+' м. A/B — середины торцевых краёв; локальная ось Y подписана относительно ориентации Stage. Все размеры в метрах. Расстояния до торцов/сторон измерены перпендикулярно к прямым границам габаритного прямоугольника, не до ближайшей точки скруглённого борта. Отражение карты не меняет A/B, мировые координаты и знаки локальных осей. Зелёные C — отдельные контрольные точки, не QuickCal.</p>' +iceSVG0528(a,true,angle,'',mx,my)+'<h2>Marker schedule</h2><table><thead><tr><th>ID</th><th>Kind</th><th>Local X</th><th>Local Y</th><th>World X/Y/Z</th><th>A (m)</th><th>B (m)</th><th>A end plane</th><th>B end plane</th><th>−Y side plane</th><th>+Y side plane</th><th>Projectors</th></tr></thead><tbody>'+rows+'</tbody></table><h2>Projector schedule</h2>'+a.stats.map(s=>'<p><b>'+safe(s.name)+'</b>: '+safe(a.points.filter(p=>p.projectors.includes(s.name)).map(p=>p.id).join(', '))+' | check: '+safe(a.checks.filter(p=>p.projectors.includes(s.name)).map(p=>p.id).join(', '))+'</p>').join('')
 }

 // 0.5.33 field documents only. No geometry, plan or Designer writes.
 function iceFieldRows0533(a,order='install'){
  const w=a.cfg.w,h=a.cfg.h;
  if(![w,h].every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid arena dimensions');
  const kind=t=>t.kind==='control'||/^C/i.test(t.id)?'C':t.kind==='edge'?'E':t.projectors.length>1?'S':'P';
  const rank={E:0,S:1,P:2,C:3};
  const rows=[...a.points,...a.checks].map(t=>{
   const [x,y]=t.local;if(![x,y].every(Number.isFinite)||Math.abs(x)>w/2+1e-6||Math.abs(y)>h/2+1e-6)throw Error('Marker outside arena bounds: '+t.id);
   const fromA=x+w/2,fromB=w/2-x,side=y>=0?'S+':'S−',offset=Math.abs(y),near=h/2-offset,far=h/2+offset,zone=(fromA<w/3?'A':fromA>2*w/3?'B':'M')+' / '+(Math.abs(y)<1e-7?'центр':side);
   return {id:t.id,kind:kind(t),zone,local:[x,y],fromA,fromB,side,offset,near,far,diagA:Math.hypot(fromA,y),diagB:Math.hypot(fromB,y),projectors:t.projectors.slice()};
  });
  const serp=(r,s)=>{const a=r.fromA<w/3?0:r.fromA>2*w/3?2:1,b=s.fromA<w/3?0:s.fromA>2*w/3?2:1;return a-b||((a%2?-1:1)*(r.local[1]-s.local[1]))||r.fromA-s.fromA||r.id.localeCompare(s.id)};
  const perimeter=r=>{const [x,y]=r.local;const d=[Math.abs(y-h/2),Math.abs(x-w/2),Math.abs(y+h/2),Math.abs(x+w/2)],i=d.indexOf(Math.min(...d));return [x+w/2,w+h/2-y,w+h+w/2-x,2*w+h+y+h/2][i]};
  rows.sort((r,s)=>order==='zone'?serp(r,s):order==='id'?r.id.localeCompare(s.id):rank[r.kind]-rank[s.kind]||(r.kind==='E'?perimeter(r)-perimeter(s):serp(r,s)));
  return rows.map((r,i)=>({...r,number:i+1}))
 }
 function iceFieldM0533(v){return (Math.abs(v)<.0005?0:v).toFixed(3).replace('.',',')}
 function iceFieldSVG0533(a,rows,angle=0,mx=false,my=false,id='field'){
  const w=a.cfg.w,h=a.cfg.h,rot=p=>iceMapTransform0532(p,angle,mx,my),vw=angle%180?h:w,vh=angle%180?w:h,W=1000,H=angle%180?980:570,s=Math.min(750/vw,(H-140)/vh),X=p=>W/2+rot(p)[0]*s,Y=p=>H/2-rot(p)[1]*s,xy=p=>[X(p),Y(p)],poly=ps=>ps.map(p=>xy(p).map(v=>v.toFixed(2)).join(',')).join(' ');
  const path=(a,b,attrs)=>'<path d="M'+xy(a).join(' ')+' L'+xy(b).join(' ')+'" '+attrs+'/>';
  const colors={E:'#b82735',S:'#b35b00',P:'#1859a3',C:'#227246'};
  let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Монтажная карта"><defs><clipPath id="'+id+'"><polygon points="'+poly(a.poly)+'"/></clipPath></defs><polygon points="'+poly(a.poly)+'" fill="#fafcfd" stroke="#1b374a" stroke-width="2.4"/><g clip-path="url(#'+id+')">';
  const gridStep=Math.max(1,Math.ceil(Math.max(w,h)/100));
  for(let x=Math.ceil(-w/2/gridStep)*gridStep;x<=w/2;x+=gridStep)out+=path([x,-h/2],[x,h/2],'stroke="'+(Math.abs(x%5)<1e-8?'#9caeb8':'#dce4e8')+'" stroke-width="'+(Math.abs(x%5)<1e-8?1:.5)+'"');
  for(let y=Math.ceil(-h/2/gridStep)*gridStep;y<=h/2;y+=gridStep)out+=path([-w/2,y],[w/2,y],'stroke="'+(Math.abs(y%5)<1e-8?'#9caeb8':'#dce4e8')+'" stroke-width="'+(Math.abs(y%5)<1e-8?1:.5)+'"');
  a.foot.forEach((p,i)=>{if(p.length<3)return;const q=[p.reduce((n,t)=>n+t[0],0)/p.length,p.reduce((n,t)=>n+t[1],0)/p.length];out+='<polygon points="'+poly(p)+'" fill="#3281b3" fill-opacity=".035" stroke="#7d9bac" stroke-width=".8"/><text x="'+X(q)+'" y="'+Y(q)+'" text-anchor="middle" font-size="12" fill="#527185">'+safe(a.stats[i]?.name||'')+'</text>'});
  out+='</g>'+path([-w/2,0],[w/2,0],'stroke="#203e52" stroke-width="2" stroke-dasharray="7 4"')+path([0,-h/2],[0,h/2],'stroke="#7894a4" stroke-dasharray="4 5"');
  const anchors=[['A · начало',[-w/2,0],[-1,0]],['B · конец',[w/2,0],[1,0]],['S+ · сторона',[0,h/2],[0,1]],['S− · сторона',[0,-h/2],[0,-1]]];
  const occupied=[];
  for(const [name,p,dir] of anchors){const q=rot(dir),[x,y]=xy(p),tx=x+q[0]*22,ty=y-q[1]*25;out+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="#162f42"/><text x="'+tx+'" y="'+(ty+5)+'" text-anchor="'+(q[0]<0?'end':q[0]>0?'start':'middle')+'" font-size="15" font-weight="bold" fill="#162f42">'+name+'</text>';occupied.push([tx-(q[0]<0?95:q[0]===0?48:0),ty-14,96,23])}
  const marks=rows.map(r=>({...r,screen:xy(r.local)}));
  for(const r of marks){const [x,y]=r.screen;occupied.push([x-6,y-6,12,12]);}
  const overlap=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
  for(const r of marks){const [x,y]=r.screen,c=colors[r.kind],lw=Math.max(44,r.id.length*9+10),lh=19;let best=null;
   for(const d of [10,23,37,53,72,100,135,175,220,280]){for(const [dx,dy] of [[1,-1],[-1,-1],[1,1],[-1,1],[0,-1],[0,1],[1,0],[-1,0]]){const box=[x+dx*d-(dx<0?lw:dx===0?lw/2:0),y+dy*d-(dy<0?lh:dy===0?lh/2:0),lw,lh];if(box[0]<4||box[1]<34||box[0]+lw>W-4||box[1]+lh>H-34||occupied.some(o=>overlap(o,box)))continue;best=box;break}if(best)break}
   // If dense labels cannot fit, use an unlabelled dot on this overview; all IDs remain on cards and schedule.
   if(best){occupied.push(best);const [bx,by]=best;out+='<path d="M'+x+' '+y+' L'+(bx+lw/2)+' '+(by+lh/2)+'" stroke="'+c+'" stroke-width=".8" opacity=".8"/><rect x="'+bx+'" y="'+by+'" width="'+lw+'" height="'+lh+'" rx="3" fill="#fff" stroke="'+c+'" stroke-width=".7"/><text x="'+(bx+lw/2)+'" y="'+(by+13.5)+'" font-size="13" font-weight="bold" text-anchor="middle" fill="'+c+'">'+safe(r.id)+'</text>'}
   out+='<circle cx="'+x+'" cy="'+y+'" r="4.4" fill="'+c+'" stroke="white" stroke-width="1"><title>'+safe(r.id)+'</title></circle>';
  }
  out+='<text x="500" y="21" font-size="15" text-anchor="middle" fill="#162f42">A–B '+iceFieldM0533(w)+' м · ширина '+iceFieldM0533(h)+' м · R '+iceFieldM0533(a.cfg.radius||0)+' м</text><text x="500" y="'+(H-10)+'" text-anchor="middle" font-size="12" fill="#354d5e">Сетка '+gridStep+' м · A/B — физически закреплённые базы · '+angle+'°'+(mx?' · Mirror X':'')+(my?' · Mirror Y':'')+' · при плотных точках сверяй ID по карточкам</text></svg>';
  return out
 }
 function iceFieldCardSVG0533(a,r,angle,mx,my){
  const w=a.cfg.w,h=a.cfg.h,rot=p=>iceMapTransform0532(p,angle,mx,my),s=Math.min(236/(angle%180?h:w),86/(angle%180?w:h)),xy=p=>{const q=rot(p);return [150+q[0]*s,58-q[1]*s]},[px,py]=xy(r.local),[ax,ay]=xy([-w/2,0]),[bx,by]=xy([w/2,0]),[fx,fy]=xy([r.local[0],0]);
  const poly=a.poly.map(p=>xy(p).join(',')).join(' ');
  let out='<svg viewBox="0 0 300 116" aria-label="Положение точки"><polygon points="'+poly+'" fill="#f3f6f7" stroke="#536f81"/><path d="M'+ax+' '+ay+' L'+bx+' '+by+'" stroke="#8ba1af" stroke-dasharray="3 3"/><path d="M'+ax+' '+ay+' L'+fx+' '+fy+' L'+px+' '+py+'" fill="none" stroke="#1260a0" stroke-width="2.2"/>';
  for(const [name,p,d] of [['A',[-w/2,0],[-1,0]],['B',[w/2,0],[1,0]],['S+',[0,h/2],[0,1]],['S−',[0,-h/2],[0,-1]]]){const [x,y]=xy(p),q=rot(d);out+='<text x="'+(x+q[0]*10)+'" y="'+(y-q[1]*10+3)+'" font-size="10" text-anchor="'+(q[0]<0?'end':q[0]>0?'start':'middle')+'" font-weight="bold">'+name+'</text>'}
  return out+'<circle cx="'+px+'" cy="'+py+'" r="4.5" fill="#b82735" stroke="#fff"/><circle cx="'+fx+'" cy="'+fy+'" r="2" fill="#1260a0"/></svg>'
 }
 function iceFieldHTML0533(a,n,angle=0,mx=false,my=false,order='install'){
  const rows=iceFieldRows0533(a,order),m=iceFieldM0533,kind={E:'Край · P',S:'Общая · P',P:'Опорная · P',C:'Контроль · C'},chunk=(r,n)=>Array.from({length:Math.ceil(r.length/n)},(_,i)=>r.slice(i*n,i*n+n)),title=s=>'<header><b>'+safe(n)+'</b><span>'+safe(s)+' · 0.5.34</span></header>';
  const groups=[['Опорные точки P',rows.filter(r=>r.kind!=='C'),'fieldP'],['Контрольные точки C — не для QuickCal',rows.filter(r=>r.kind==='C'),'fieldC']];
  const instruction='<p><b>Сначала закрепи базы:</b> A и B — середины торцов, S+ и S− — стороны, подписанные на схеме. Сверь фактические размеры, направление и положение площадки с проектом. Проложи прямую A–B. От A отмерь расстояние вдоль этой линии, затем под 90° отложи поперечное смещение в указанную сторону. Для проверки измерь прямые расстояния от самих меток A и B. Не путай эти диагонали с продольными размерами.</p>';
  const legend='<div class="legend"><span>Красный: край P</span><span>Оранжевый: общий P</span><span>Синий: опорный P</span><span>Зелёный: контроль C</span></div>';
  const note='<p class="note">Размеры в метрах с шагом отображения 1 мм, не гарантия точности. Прямые границы — линии габаритного прямоугольника, а не дуга скругления. Для скруглённых углов используй базу A–B и диагональные измерения. C проверяют стыки, но не используются для сведения. Если фактическая арена не совпадает с проектом, останови разметку и уточни модель.</p>';
  const mapPages=groups.filter(g=>g[1].length).map(([label,rr,id])=>'<section class="page map">'+title(label)+'<h1>'+label+'</h1>'+iceFieldSVG0533(a,rr,angle,mx,my,id)+legend+(id==='fieldP'?instruction: '<p>Размечай C отдельно от P. Эти точки служат независимой проверкой, их нельзя добавлять в QuickCal как опорные.</p>')+note+'</section>').join('');
  const tablePages=chunk(rows,12).map((rr,i)=>'<section class="page schedule">'+title('Ведомость '+(i+1))+'<h1>Порядок разметки · '+(order==='zone'?'по зонам':order==='id'?'по ID':'край → общие → опорные → контроль')+'</h1><p>Первое измерение — вдоль A–B. Второе — перпендикулярно от осевой линии. Две диагонали — независимая проверка.</p><table><thead><tr><th>№ / ID</th><th>Тип / зона</th><th>Вдоль от A, м</th><th>От оси, м / сторона</th><th>До прямой стороны, м</th><th>Рулетка A → точка, м</th><th>Рулетка B → точка, м</th><th>PJ</th><th>Готово</th></tr></thead><tbody>'+rr.map(r=>'<tr><td>'+r.number+'<br><b>'+safe(r.id)+'</b></td><td>'+kind[r.kind]+'<br>'+safe(r.zone)+'</td><td class="num">'+m(r.fromA)+'</td><td class="num">'+m(r.offset)+' '+(r.offset<1e-7?'ось':r.side)+'</td><td class="num">'+m(r.near)+' '+r.side+'</td><td class="num">'+m(r.diagA)+'</td><td class="num">'+m(r.diagB)+'</td><td>'+safe(r.projectors.join(', '))+'</td><td>□</td></tr>').join('')+'</tbody></table><p>Бригада: ____________________ Дата: ____________ Замечания: ______________________________</p></section>').join('');
  const cards=chunk(rows,6).map((rr,i)=>'<section class="page cards">'+title('Карточки '+(i+1))+'<div class="cardgrid">'+rr.map(r=>'<article><div class="cardhead"><strong>'+safe(r.id)+'</strong><span>№ '+r.number+' · '+kind[r.kind]+'</span></div>'+iceFieldCardSVG0533(a,r,angle,mx,my)+'<div class="mainmeasure"><b>'+m(r.fromA)+' м</b> вдоль от A<br><b>'+m(r.offset)+' м</b> '+(r.offset<1e-7?'на оси':'от оси к '+r.side)+'</div><div>Проверка рулеткой: A '+m(r.diagA)+' / B '+m(r.diagB)+' м</div><div>До прямых границ: A '+m(r.fromA)+' / B '+m(r.fromB)+' м<br>'+r.side+' '+m(r.near)+' / противоположная '+m(r.far)+' м</div><div>PJ: '+safe(r.projectors.join(', '))+'</div><div>□ отмечено &nbsp; □ проверено</div></article>').join('')+'</div></section>').join('');
  return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safe(n)+' — монтажная карта</title><style> *{box-sizing:border-box}body{font:14px Arial,sans-serif;color:#142d3d;background:#e8eef1;margin:0} .toolbar{position:sticky;top:0;background:#163547;color:white;padding:12px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;z-index:2}button,select{font:inherit;padding:8px}.page{background:#fff;max-width:1120px;padding:20px;margin:16px auto}header{display:flex;justify-content:space-between;border-bottom:1px solid #8a9ba6;padding-bottom:5px;font-size:12px}h1{font-size:23px;margin:8px 0}p{margin:7px 0;line-height:1.35}svg{display:block;width:100%;height:auto}.map svg{max-height:520px}.legend{display:flex;gap:18px;flex-wrap:wrap;font-weight:bold;font-size:12px}.note{font-size:11px;color:#425763}table{width:100%;border-collapse:collapse;table-layout:auto;font-size:13px}th,td{border:1px solid #bcc9d0;text-align:left;padding:5px;vertical-align:middle}th{background:#e5edf1}tr:nth-child(even){background:#f4f7f8}.num{font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:bold}.cardgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:8px}article{border:1px solid #8b9ca6;padding:8px;border-radius:4px;line-height:1.35;overflow-wrap:anywhere;font-size:12px}article svg{height:92px} .cardhead{display:flex;justify-content:space-between;align-items:center;gap:4px}.cardhead strong{font-size:22px}.mainmeasure{font-size:14px;margin:4px 0}.mainmeasure b{font-size:17px}body[data-view="map"] .page:not(.map),body[data-view="schedule"] .page:not(.schedule),body[data-view="cards"] .page:not(.cards){display:none}@media(max-width:700px){.page{margin:4px;padding:10px}.schedule{overflow:auto}.cardgrid{grid-template-columns:1fr 1fr}}@page{size:A4 landscape;margin:8mm}@media print{body{background:white}.toolbar{display:none}.page{margin:0;padding:0;max-width:none}.page+.page{break-before:page;page-break-before:always}body:not([data-view="all"]) .page{break-before:auto;page-break-before:auto}body[data-view="map"] .map+.map,body[data-view="schedule"] .schedule+.schedule,body[data-view="cards"] .cards+.cards{break-before:page;page-break-before:always}h1{font-size:18px}.map svg{max-height:110mm}.map p{font-size:11px}.cardgrid{grid-template-columns:repeat(3,minmax(0,1fr));gap:3mm}article{break-inside:avoid;font-size:10px;padding:2mm}article svg{height:22mm}.cardhead strong{font-size:18px}.mainmeasure{font-size:12px}.mainmeasure b{font-size:15px}table{font-size:11px}th,td{padding:3px}tr{break-inside:avoid}thead{display:table-header-group}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body data-view="all"><div class="toolbar"><b>Монтажная карта · '+safe(n)+'</b><label>Раздел <select onchange="document.body.dataset.view=this.value"><option value="all">Всё</option><option value="map">Карты</option><option value="schedule">Ведомость</option><option value="cards">Карточки</option></select></label><button onclick="window.print()">Печать / PDF</button></div>'+mapPages+tablePages+cards+'</body></html>'
 }
 function iceFieldCSV0533(a,order='install'){
  const q=s=>'"'+String(s??'').replace(/"/g,'""')+'"',m=iceFieldM0533;
  return '\ufeff'+[['№','ID','Тип','Зона','Вдоль от A (м)','От оси (м)','Сторона','Рулетка A–точка (м)','Рулетка B–точка (м)','До торца B (м)','До ближней прямой стороны (м)','До дальней прямой стороны (м)','Проекторы','Отмечено','Проверено'],...iceFieldRows0533(a,order).map(r=>[r.number,r.id,r.kind,r.zone,m(r.fromA),m(r.offset),r.offset<1e-7?'ось':r.side,m(r.diagA),m(r.diagB),m(r.fromB),m(r.near),m(r.far),r.projectors.join(', '),'',''])].map(r=>r.map(q).join(';')).join('\r\n')
 }

 function iceError0528(a,tol=Number.isFinite(a.toleranceMm080)&&a.toleranceMm080>=1&&a.toleranceMm080<=100?a.toleranceMm080:20){
  const rows=a.result.seams.map(s=>{const errors=[];for(const id of s.checks){const k=a.measurements?.[id],x=k?.[s.a],y=k?.[s.b];if([x,y].every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)))errors.push({id,mm:iceM0528.dist(x,y)})}return {...s,errors,max:errors.length?Math.max(...errors.map(e=>e.mm)):null,complete:s.checks.length>0&&errors.length===s.checks.length,pass:errors.some(e=>e.mm>tol)?false:s.checks.length>0&&errors.length===s.checks.length?true:null}});
  return {toleranceMm:tol,seams:rows,measured:rows.filter(r=>r.complete).length,partial:rows.filter(r=>!r.complete&&r.errors.length).length,passed:rows.filter(r=>r.pass===true).length,failed:rows.filter(r=>r.pass===false).length}
 }
 async function iceSend0528(ep,q){
  importedWriteGuard080(project,q);try{
  if(!localDesktop)throw Error('Для связи с Designer открой настольное приложение.');
  const info=await fetch('/bridge/info',{cache:'no-store'}).then(r=>r.json());
  const r=await fetch('/bridge/show/0310',{method:'POST',headers:{'X-D3PB-Token':info.token,'Content-Type':'application/json'},body:JSON.stringify({host:ep.host,port:ep.port,root:ep.root||'',...q})});
  let v=await r.json();if(!r.ok||v.error)throw Error(v.error||r.status);
  for(let i=0;i<8;i++){if(typeof v==='string'){try{v=JSON.parse(v);continue}catch{break}}if(!v||typeof v!=='object'||v.show0310||v.show037||v.show038||v.mesh036)break;const n=v.value??v.returnValue??v.result;if(n===undefined||n===v)break;v=n}
  if(!v||typeof v.status!=='string')throw Error('Unexpected Designer response');
  observeDesigner080(ep,q,v);return v
  }catch(e){observeDesigner080(ep,q,null,e);throw e}
 }
 async function iceProbe0528(ep){
  const v=await iceSend0528(ep,{op:'probe'});if(v.status!=='OK'||!Array.isArray(v.identity)||!Array.isArray(v.stage))throw Error('Designer probe: '+JSON.stringify(v));
  const audit=await iceSend0528(ep,{op:'iceAudit0528',identity:v.identity});if(audit.status!=='OK'||JSON.stringify(audit.identity)!==JSON.stringify(v.identity))throw Error('QuickCal audit: '+JSON.stringify(audit));
  let capabilities=null;try{capabilities=await iceSend0528(ep,{op:'iceCapabilities0531'})}catch(e){capabilities={status:'UNAVAILABLE',message:e.message}}
  return {v,audit:{...audit,capabilities}}
 }
 function iceSurfaceRemote0528(o,v){const m=v.stage.filter(s=>String(s.name).toLowerCase()===o.name.toLowerCase()&&s.kind==='surface');if(m.length!==1||!m[0].uid||!m[0].path)throw Error('Сначала Build / Sync в Designer: нужен подтверждённый Screen2 '+o.name);return {surfaceUid:m[0].uid,surfacePath:m[0].path}}
 function iceRefNames0528(a,o){return a.result.points.map(t=>({name:iceName0528(o.name)+'_'+t.id,local:[...t.local,0],world:t.world.slice()}))}
 function iceAuditMatches0528(a,o,audit){
  const refs=iceRefNames0528(a,o);
  const rows=refs.map(t=>{const q=audit.references.filter(r=>r.name===t.name.toLowerCase()&&!r.error);return q.length===1&&iceM0528.dist(q[0].world,t.world)<.001?{...t,uid:q[0].uid}:null});
  return rows.every(r=>r&&r.uid)?rows:null
 }
 function iceTestMedia0528(o,a){
  const [W,H]=resolution(o);if(![W,H].every(n=>Number.isInteger(n)&&n>0&&n<=8192)||W*H>32e6)throw Error('Test PNG: максимум 8192 px / 32 MP');
  const kinds=['markers','grid','white','gray','rgb','uv_orientation'],assets=[];
  for(const k of kinds){const c=mediaCanvas(W,H),g=c.getContext('2d');g.fillStyle=k==='white'?'#fff':k==='gray'?'#808080':k==='rgb'?'#000':'#111';g.fillRect(0,0,W,H);
   const px=p=>(p[0]/a.cfg.w+.5)*W,py=p=>(.5-p[1]/a.cfg.h)*H;
   if(k==='uv_orientation'){const size=Math.max(20,Math.round(W/40));g.font='bold '+size+'px sans-serif';g.textAlign='center';for(const [x,y,col,label] of [[.13,.14,'#dc4141','A / TOP LEFT'],[.87,.14,'#36ac62','B / TOP RIGHT'],[.13,.86,'#327bd1','A / BOTTOM LEFT'],[.87,.86,'#daa82e','B / BOTTOM RIGHT']]){g.fillStyle=col;g.fillRect((x-.12)*W,(y-.09)*H,.24*W,.18*H);g.fillStyle='#fff';g.fillText(label,x*W,y*H)}g.fillStyle='#fff';g.fillText('LOCAL +X → / +Y ↑',W/2,H/2)}
   if(k==='rgb'){['#f00','#0f0','#00f','#fff'].forEach((col,i)=>{g.fillStyle=col;g.fillRect(i*W/4,0,W/4,H)})}
   if(k==='markers'||k==='grid'){
    g.strokeStyle='#eee';g.lineWidth=Math.max(1,W/1800);
    for(let x=Math.ceil(-a.cfg.w/2);x<a.cfg.w/2;x++){g.beginPath();g.moveTo(px([x,0]),0);g.lineTo(px([x,0]),H);g.stroke()}
    for(let y=Math.ceil(-a.cfg.h/2);y<a.cfg.h/2;y++){g.beginPath();g.moveTo(0,py([0,y]));g.lineTo(W,py([0,y]));g.stroke()}
    g.strokeStyle='#f9c44d';g.lineWidth=Math.max(2,W/700);g.beginPath();a.poly.forEach((p,i)=>i?g.lineTo(px(p),py(p)):g.moveTo(px(p),py(p)));g.closePath();g.stroke();
    if(k==='markers')for(const p of [...a.points,...a.checks]){const x=px(p.local),y=py(p.local),r=Math.max(6,W/300);g.strokeStyle=p.kind==='control'?'#5dff9d':'#ffb35b';g.lineWidth=Math.max(2,W/1400);g.beginPath();g.moveTo(x-r,y);g.lineTo(x+r,y);g.moveTo(x,y-r);g.lineTo(x,y+r);g.stroke();g.font=Math.max(10,W/230)+'px sans-serif';g.fillStyle=g.strokeStyle;g.fillText(p.id,Math.max(1,Math.min(W-50,x+4)),Math.max(12,y-4))}
   }
   const x=uvAsset0514(o,c,'ICE_'+k);const prior=mediaAssets().find(b=>b.data===x.data&&b.w===W&&b.h===H);if(!prior&&!assets.some(b=>b.data===x.data))assets.push(x)
  }
  uvLimit0514(assets);change(()=>project.media=[...mediaAssets(),...assets]);say('Calibration test media: '+assets.length+' новых PNG. Назначь в Timeline вручную.','good')
 }
 function openIce0528(){
  const owner=project,existing=project.ice0528;
  let sid=existing?.surfaceId||obj()?.id||project.target,manual=clone(existing?.manual||[]),excluded=clone(existing?.excluded||[]),draft=existing?clone(existing.result):null,cfg=existing?clone(existing.cfg):{radius:0,margin:.04,count:6,spacing:1},sig=existing?.signature||null,live=existing?.lastAudit||null,busy=false,log='';
  let mapAngle=0,mapFilter='',mirrorX=false,mirrorY=false;
  const mapKey=()=> 'd3pb-ice-map-0532:'+JSON.stringify([projectID300(owner),sid]);
  function readMap(){let v={};try{v=JSON.parse(localStorage.getItem(mapKey())||'{}')}catch{}const q=iceMapPrefs0532(v||{});mapAngle=q.angle;mirrorX=q.mx;mirrorY=q.my;mapFilter=''}
  function storeMap(){try{localStorage.setItem(mapKey(),JSON.stringify({angle:mapAngle,mx:mirrorX,my:mirrorY}))}catch(e){status('Map preferences not saved: '+e.message)}}
  readMap();
  let ep={host:'',port:80,root:''};try{Object.assign(ep,JSON.parse(localStorage.getItem('d3pb-endpoint')||'{}'));ep.root=localStorage.getItem('d3pb-mesh-root:'+ep.host)||''}catch{}
  const own=()=>{if(project!==owner||!$('#modal').open)throw Error('Проект или окно изменилось');};
  const source=()=>project.objects.find(o=>o.id===sid);
  const surfaceDefaults=()=>{const o=source();if(o?.type==='surface')cfg.radius=(o.cornerRadius||0)*o.scale};
  if(!existing)surfaceDefaults();
  const status=s=>{log=s;if($('#iceStatus0528'))$('#iceStatus0528').textContent=s};
  const locked=()=>!!project.ice0528?.locked;
  const val=id=>Number($('#'+id).value);
  function config(){const i=iceInput0528(source());cfg={w:i.wh[0],h:i.wh[1],radius:val('iceR0528'),margin:val('iceMargin0528')/100,count:Math.round(val('iceN0528')),spacing:val('iceSpacing0528')};return i}
  function allocateFeeds0532(){
   own();const o=source();if(!o)throw Error('Выбери лёд');const cfg=project.server,group=icePJs0528(o),prefs=JSON.parse(localStorage.getItem('d3pb-build058:'+projectID300(project))||'{}');
   const proposal=iceFeedAllocation0532({...cfg,rasters:feedRasters0534(cfg,rasterText080())},group,sourceTiles(),o.id);
   if(!confirm('Локальный план отдельных выходов (Designer не изменяется):\n'+proposal.assignments.map(a=>a.name+' → S'+a.server+'.'+a.output+' · '+a.w+'×'+a.h).join('\n')+'\nПереназначить только эту группу? Остальные источники сохраняются.'))return;
   const byId=new Map(group.map(p=>[p.id,p])),next=[...proposal.keep,...proposal.assignments.map(a=>newTile(byId.get(a.id),0,0,a.w,a.h,a.out,0,0))];
   if(next.some(t=>proposal.assignments.some(a=>a.id===t.id)&&placementIssue(t,next)))throw Error('Feed layout conflict; ничего не изменено');
   change(()=>{project.feedLayout=next});status('Feed plan: '+group.length+' PJ на отдельных выходах. Проверь Feed workspace, затем Build / Sync → Feeds only. Геометрия и QuickCal не изменены.');render()
  }
  function calculate(refresh=true){
   own();if(locked())throw Error('Калибровка защищена. Для нового плана сначала создай копию или явно разблокируй.');
   const i=config();if(!i.ps.length)throw Error('Назначь проекторы на лёд');
   const next=iceM0528.plan(i.frame,i.ps,cfg,manual,excluded);
   if(next.points.length>300)throw Error('Слишком много маркеров для одного переноса');
   sig=iceSignature0528(i.o);draft=next;
   status('Рассчитано: '+draft.points.length+' P + '+draft.checks.length+' C');if(refresh)render()
  }

  function autoLayout0529(){
   own();if(locked())throw Error('Calibration Lock: расстановка защищена. Для новой геометрии используй копию проекта.');
   const input=config(),o=input.o,existing=icePJs0528(o),isNew=!existing.length,wh=input.wh,initialSignature=iceSignature0528(o);
   if(existing.some(p=>iceLocked0528(p)||(Array.isArray(p.targetIds058)&&p.targetIds058.some(id=>id!==o.id))))throw Error('Auto Layout: сначала назначь проекторы только на выбранный лёд. Защищённые объекты не перемещаются.');
   const initialCount=existing.length||14,mean=existing.length?existing.reduce((s,p)=>s+Math.max(0,p.pos[1]-o.pos[1]),0)/existing.length:16;
   let settings={count:initialCount,cols:0,orientation:'auto',mode:'throw',height:Math.max(.1,mean||16),overlap:Math.max(.15,2*cfg.margin+.03),zoom:false};
   let previousProfile=null,remember=false;
   const options=(n,c)=>'<option value="0">Auto (best grid)</option>'+Array.from({length:n},(_,i)=>i+1).filter(i=>n%i===0).map(i=>'<option value="'+i+'" '+(i===c?'selected':'')+'>'+i+' × '+n/i+'</option>').join('');
   function form(){
    modal('Ice Auto Layout · '+appVersion,
    '<p><b>'+safe(o.name)+'</b> · '+wh.map(v=>v.toFixed(2)).join(' × ')+' m · '+(isNew?'создание новой группы':existing.length+' существующих проекторов')+'</p>'+
    (isNew?'<label>Количество проекторов (1–64)</label><input id="iceLayoutCount0529" type="number" min="1" max="64" value="'+settings.count+'">'+profileFields():'<p class="note">ID, имена, профили, разрешения, Feeds и медиа существующих проекторов сохраняются. Меняются Position, Aim, Roll; Lens Shift обнуляется. Локальная ручная калибровка сбрасывается только после Apply.</p>')+
    '<div class="formgrid"><div><label>Grid (columns × rows)</label><select id="iceLayoutCols0529">'+options(settings.count,settings.cols)+'</select></div><div><label>Orientation</label><select id="iceLayoutOrient0529"><option value="auto">Auto</option><option value="landscape">Landscape</option><option value="portrait">Portrait</option></select></div><div><label>Linear overlap (%)</label><input id="iceLayoutOverlap0529" type="number" min="0" max="45" step="1" value="'+(settings.overlap*100).toFixed(1)+'"></div><div><label>Mounting mode</label><select id="iceLayoutMode0529"><option value="throw">Keep Throw / calculate height</option><option value="height">Fixed height (above ice)</option></select></div><div><label>Fixed height (m above ice)</label><input id="iceLayoutHeight0529" type="number" min=".1" max="500" step=".1" value="'+settings.height.toFixed(2)+'"></div></div><label><input id="iceLayoutZoom0529" type="checkbox" '+(settings.zoom?'checked':'')+'> Fixed height: adjust Throw within lens range</label><p class="note">Перекрытие увеличивается при необходимости для запаса QuickCal. Расчёт вертикального подвеса — предварительная геометрия, не проверка допустимости реального риггинга. Без препятствий, теней и фотометрии.</p>',
    ()=>{
     if(project!==owner||locked()||iceSignature0528(o)!==initialSignature)throw Error('Сцена изменилась. Открой Auto Layout заново.');
     settings={count:isNew?val('iceLayoutCount0529'):existing.length,cols:val('iceLayoutCols0529'),orientation:$('#iceLayoutOrient0529').value,mode:$('#iceLayoutMode0529').value,height:val('iceLayoutHeight0529'),overlap:val('iceLayoutOverlap0529')/100,zoom:$('#iceLayoutZoom0529').checked};
     if(!Number.isInteger(settings.count)||settings.count<1||settings.count>64||(isNew&&project.objects.length+settings.count>1500))throw Error('Количество: 1–64; лимит объектов 1500');
     let ps;
     if(isNew){
      const d=getProfileFields();previousProfile=d;remember=$('#pjRemember').checked;
      const used=new Set(project.objects.map(x=>x.name.toLowerCase()));let k=1;
      ps=Array.from({length:settings.count},()=>{let name;do{name='PJ_'+String(k++).padStart(2,'0')}while(used.has(name.toLowerCase()));used.add(name.toLowerCase());return make('projector',name,{...clone(d),targetIds058:[o.id],pos:[o.pos[0],o.pos[1]+Math.max(.1,settings.height||16),o.pos[2]],aim:o.pos.slice()})});
     }else ps=existing.slice().sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
     const layout=iceLayoutObjects0529(ps,cfg,input.frame,settings),prepared=layout.result.map(p=>{const b=projectorBasis(p);if(!b)throw Error('Invalid projector orientation: '+p.name);return {id:p.id,name:p.name,pos:p.pos,aim:p.aim,f:b.f,r:b.r,u:b.u,throw:p.throw,shiftX:p.shiftX,shiftY:p.shiftY,roll:p.roll,pxW:p.pxW,pxH:p.pxH,targets:[o.id]}});
     const candidate=iceM0528.plan(input.frame,prepared,cfg,manual,excluded),coverage=iceLayoutCoverage0529(candidate);
     if(candidate.points.length>300)throw Error('Слишком много маркеров. Уменьши число точек.');
     const pct=x=>(x*100).toFixed(1)+'%',heights=layout.units.map(q=>q.height),th=layout.units.map(q=>q.throw),range=x=>Math.min(...x).toFixed(2)+(Math.max(...x)-Math.min(...x)>.0001?'–'+Math.max(...x).toFixed(2):'');
     const incomplete=coverage.safe<.99999||coverage.edge<.99999||candidate.stats.some(s=>s.count<cfg.count||s.span<.35)||candidate.seams.some(s=>s.points.length<2);
     $('#modal').close();
     modal('Auto Layout · preview',
      '<p><b>'+layout.c+' × '+layout.r+' · '+(layout.portrait?'Portrait':'Landscape')+'</b> · '+layout.result.length+' PJ</p>'+
      '<div class="stats"><div class="stat"><small>Coverage (sampled)</small><b>'+pct(coverage.raw)+'</b></div><div class="stat"><small>Safe coverage</small><b>'+pct(coverage.safe)+'</b></div><div class="stat"><small>Safe perimeter</small><b>'+pct(coverage.edge)+'</b></div><div class="stat"><small>Linear overlap ≥</small><b>'+pct(layout.overlap)+'</b></div></div>'+
      '<p>Высота от льда: <b>'+range(heights)+' м</b> · Throw: <b>'+range(th)+'</b> · минимальный кадр: '+layout.tw.toFixed(2)+' × '+layout.th.toFixed(2)+' м · общая зона: '+layout.gw.toFixed(2)+' × '+layout.gh.toFixed(2)+' м.</p>'+
      '<p>Калибровка: '+candidate.points.length+' P · '+candidate.checks.length+' C · '+candidate.seams.length+' общих зон.</p>'+
      (incomplete?'<p style="color:#e8a56a"><b>Недостаточное покрытие / опорные точки.</b> Измени высоту, оптику, число проекторов или схему. Применение только для дальнейшего проектирования.</p>':'<p class="note">Расчётное покрытие и периметр проверены на сетке выборки. На монтаже обязательно проверь физические ограничения и QuickCal.</p>')+
      iceSVG0528(candidate)+
      '<div style="max-height:180px;overflow:auto"><table style="width:100%;font-size:12px"><tr><th>PJ</th><th>XYZ (m)</th><th>Throw</th><th>Roll</th></tr>'+layout.result.map(p=>'<tr><td>'+safe(p.name)+'</td><td>'+p.pos.map(x=>x.toFixed(2)).join(' / ')+'</td><td>'+p.throw.toFixed(3)+'</td><td>'+p.roll.toFixed(1)+'°</td></tr>').join('')+'</table></div><button id="iceLayoutBack0529">← Adjust parameters</button>',
      ()=>{
       if(project!==owner||locked()||iceSignature0528(o)!==initialSignature)throw Error('Сцена изменилась. Auto Layout отменён.');
       if(incomplete&&!confirm('Покрытие или точки недостаточны. Применить расчётную расстановку только для теста?'))return false;
       if(!isNew&&!confirm('Переместить '+existing.length+' существующих проекторов? Ручная локальная калибровка этих проекторов будет сброшена. В Designer ничего не записывается.'))return false;
       change(()=>{
        if(isNew){for(const p of layout.result)project.objects.push(p);if(remember&&previousProfile?.profile){const d=previousProfile,p=d.profile;project.pjCatalog??=[];project.pjCatalog.push({id:uid(),brand:p.brand,model:p.model,w:d.pxW,h:d.pxH,lm:d.lumens,lenses:[[p.lens,p.min,p.max]]})}}
        else for(const q of layout.result){const p=project.objects.find(p=>p.id===q.id);Object.assign(p,{pos:q.pos,aim:q.aim,roll:q.roll,throw:q.throw,shiftX:0,shiftY:0,targetIds058:[o.id],calibration:defaultCal()})}
        project.target=o.id;selected=o.id;projectionSelection=new Set(layout.result.map(p=>p.id))
       });
       draft=candidate;sig=iceSignature0528(o);live=null;
       status('Auto Layout: '+layout.c+' × '+layout.r+' · safe coverage '+pct(coverage.safe)+' · '+candidate.points.length+' P. Проверь карту и Commit as Screen2 OBJ.');
       $('#modal').close();render();return false
      },'Apply layout + points');
     $('#iceLayoutBack0529').onclick=()=>{$('#modal').close();form()};
     $('#modalCancel').onclick=()=>{$('#modal').close();render()};
     return false
    },'Preview layout');
    $('#iceLayoutOrient0529').value=settings.orientation;$('#iceLayoutMode0529').value=settings.mode;
    if(isNew){bindProfileFields();if(previousProfile){const d=previousProfile;setProfileFields({brand:d.profile.brand,model:d.profile.model,lens:d.profile.lens,w:d.pxW,h:d.pxH,lm:d.lumens,min:d.profile.min,max:d.profile.max,throw:d.throw});$('#pjRemember').checked=remember}$('#iceLayoutCount0529').onchange=()=>{const n=val('iceLayoutCount0529');settings.cols=0;$('#iceLayoutCols0529').innerHTML=options(Number.isInteger(n)&&n>=1&&n<=64?n:1,0)}}
    const mode=()=>{$('#iceLayoutHeight0529').disabled=$('#iceLayoutMode0529').value!=='height';$('#iceLayoutZoom0529').disabled=$('#iceLayoutMode0529').value!=='height'};$('#iceLayoutMode0529').onchange=mode;mode();
    $('#modalCancel').onclick=()=>{$('#modal').close();render()};
   }
   form()
  }

  function ensureDraft(){if(!draft||!source()||sig!==iceSignature0528(source()))throw Error('Пересчитай план после изменения геометрии / проекторов.');return draft}
  function commit(){
   own();if(locked())throw Error('План защищён');
   const o=source();if(!o)throw Error('Выбери поверхность для преобразования.');
   if(!draft||sig!==iceSignature0528(o))calculate(false);
   const d=ensureDraft();
   const cancel=()=>{status('Преобразование отменено. Расчёт доступен в разделе «Маркеры».');render()};
   if(o.type==='model'&&project.ice0528?.surfaceId===o.id&&project.ice0528.signature===sig&&JSON.stringify(project.ice0528.result)===JSON.stringify(d)){
    status(o.name+' уже сохранён как Screen2 OBJ.');return
   }
   if(d.stats.some(s=>s.warning)&&!confirm('В плане есть недостаточное покрытие / точки. Сохранить для дальнейшего проектирования?'))return cancel();
   if(!confirm('Рассчитано '+d.points.length+' P и '+d.checks.length+' C. Сделать '+o.name+' единым метрическим OBJ (Screen2)? ID, позиция, UV-растр, медиа и ссылки сохраняются. Если в Designer уже есть другая сетка, используй копию проекта или новое имя; старый ресурс не заменяется.'))return cancel();
   change(()=>{Object.assign(o,clone(d.geometry),{type:'model',scale:1,exportRole0517:'surface',width:d.cfg.w,height:d.cfg.h});for(const p of icePJs0528(o))if(!Array.isArray(p.targetIds058))p.targetIds058=[o.id];project.target=o.id;selected=o.id;project.ice0528={schema:1,surfaceId:o.id,cfg:clone(d.cfg),manual:clone(manual),excluded:clone(excluded),result:clone(d),locked:false,measurements:{},lastAudit:null,signature:''};project.ice0528.signature=iceSignature0528(o)});
   sig=project.ice0528.signature;status(o.name+' сохранён как Screen2 OBJ в локальной сцене. Для файла нажми OBJ в разделе «Маркеры».');render()
  }
  function inputs(){
   ep={host:$('#iceHost0528').value.trim(),port:Math.round(val('icePort0528')),root:ep.root};if(!/^\d{1,3}(\.\d{1,3}){3}$/.test(ep.host)||ep.host.split('.').some(n=>+n>255)||ep.port<1||ep.port>65535)throw Error('Введи IPv4 Designer и порт');return ep
  }
  function action(fn){return async()=>{if(busy)return;busy=true;const buttons=$$('#modalBody button');buttons.forEach(b=>b.disabled=true);try{own();await fn()}catch(e){status(e.message||String(e));say(e.message||String(e),'warn')}finally{busy=false;buttons.forEach(b=>{if(b.isConnected)b.disabled=false})}}}
  function savedCurrent(){const q=iceCurrent0528();if(q.a.surfaceId!==sid||!draft||JSON.stringify([draft.cfg,draft.points,draft.checks])!==JSON.stringify([q.a.result.cfg,q.a.result.points,q.a.result.checks]))throw Error('Сначала Commit показанного плана. Операции Designer работают только с сохранённой геометрией.');return q}
  async function getLive(){
   const {a,o}=savedCurrent();const e=inputs(),r=await iceProbe0528(e);own();if(a.lastAudit?.identity&&JSON.stringify(a.lastAudit.identity)!==JSON.stringify(r.audit.identity)&&a.locked)throw Error('Designer project/Stage изменился. Защищённый план привязан к прежней сцене.\nСохранён: '+a.lastAudit.identity.join(' / ')+'\nТекущий: '+r.audit.identity.join(' / ')+'\nДля нового проекта используй копию и Unlock planning.');
   iceSurfaceRemote0528(o,r.v);live={...r.audit,ep:{host:e.host,port:e.port},checkedAt:new Date().toISOString()};
   change(()=>a.lastAudit=clone(live));return {...r,a,o,e}
  }
  async function audit(){const r=await getLive();const c=r.audit.capabilities,ver=c?.version;status('Designer '+(ver?'r'+[ver.major,ver.minor,ver.hotfix].join('.'):'version unknown')+' · API '+JSON.stringify(c?.capabilities||{})+'\nQuickCal: '+r.audit.projectors.length+' projectors · '+r.audit.references.length+' reference points. Данные конфигурации не заменяют Design.');render()}
  async function refs(){
   const {a,o,e,v,audit}=await getLive();if(a.result.coverage<.999&&!confirm('Расчётное покрытие '+(a.result.coverage*100).toFixed(1)+'%. Есть непокрытые зоны. Продолжить только на тестовом проекте?'))return;if(a.result.stats.some(s=>s.count<a.cfg.count||s.span<.35))throw Error('Недостаточно хорошо распределённых точек. Исправь проект перед QuickCal.');
   const payload={op:'iceRefs0528',identity:v.identity,...iceSurfaceRemote0528(o,v),position:o.pos,rotation:iceRotation0531(o),resolution:resolution(o),points:iceRefNames0528(a,o)};
   const preview=await iceSend0528(e,{...payload,preview:true});if(preview.status!=='REFS_PREVIEW')throw Error('Reference preflight: '+JSON.stringify(preview));
   const uv=preview.transform?.uvSamples||[];if(uv.length){const variants=[[false,false],[false,true],[true,false],[true,true]].map(([fu,fv])=>({flipU:fu,flipV:fv,max:Math.max(...uv.map(t=>Math.hypot(t.uv[0]-(fu?.5-t.local[0]/a.cfg.w:.5+t.local[0]/a.cfg.w),t.uv[1]-(fv?.5-t.local[1]/a.cfg.h:.5+t.local[1]/a.cfg.h))))})).sort((a,b)=>a.max-b.max);preview.uvDiagnostic=variants[0];}else preview.uvDiagnostic={unavailable:true};
   await saveReportDisk('Ice_UV_preflight_0531',{identity:v.identity,preview});
   if(!confirm('Проверено мировых вершин: '+preview.verifiedVertices+'. UV: '+(preview.uvDiagnostic.unavailable?'unknown':JSON.stringify(preview.uvDiagnostic))+'. Проверить изображение через Test PNGs. Создать '+preview.create.length+' Reference Points на '+o.name+'? '+preview.existing.length+' совпадают. Существующие точки не изменяются. Используй копию Designer в Solo.'))return;
   if(localDesktop)await saveReportDisk('Ice_reference_before_0528',{identity:v.identity,preview,plan:a.result.points});
   // Protect immediately, even if an API call only partly succeeds.
   change(()=>a.locked=true);
   const missing=new Set(preview.create.map(n=>n.toLowerCase())),pending=payload.points.filter(t=>missing.has(t.name.toLowerCase())),batches=[];
   if(pending.length){batches.push(pending.slice(0,1));for(let i=1;i<pending.length;i+=12)batches.push(pending.slice(i,i+12))}
   for(let i=0;i<batches.length;i++){own();const r=await iceSend0528(e,{...payload,points:batches[i],preview:false});if(localDesktop)await saveReportDisk('Ice_reference_batch_0528',{identity:v.identity,batch:i+1,result:r});if(!['APPLIED','EXISTING'].includes(r.status))throw Error('Reference transfer: '+JSON.stringify(r)+' — Calibration Lock включён; проверь отчёт');status('Reference batch '+(i+1)+' / '+batches.length+' confirmed')}
   const after=await iceProbe0528(e);own();if(JSON.stringify(after.audit.identity)!==JSON.stringify(v.identity)||!iceAuditMatches0528(a,o,after.audit))throw Error('Reference readback failed; не начинай lineup до проверки.');
   live={...after.audit,ep:{host:e.host,port:e.port},checkedAt:new Date().toISOString()};change(()=>a.lastAudit=clone(live));status('Все P подтверждены по UID и координатам. Calibration Lock включён.');render()
  }
  function adjacency(a,text){
   const lines=text.split(/\n/).map(x=>x.trim()).filter(Boolean),names=a.result.stats.map(x=>x.name),map=new Map();
   for(const l of lines){const parts=l.split('=');if(parts.length!==2)throw Error('Формат PJ_01=PJ_02,PJ_03');const n=parts[0].trim(),inc=parts[1].split(',').map(x=>x.trim()).filter(Boolean);if(!names.includes(n)||map.has(n)||inc.includes(n)||inc.some(x=>!names.includes(x))||new Set(inc).size!==inc.length||inc.length>11)throw Error('Некорректный список / лимит 12: '+n);map.set(n,inc)}
   if(map.size!==names.length||names.some(n=>map.get(n).some(m=>!map.get(m)?.includes(n))))throw Error('Нужны все проекторы и симметричные списки соседей');return map
  }
  async function blend(previewOnly=false){
   const adj=$('#iceAdj0528').value,modeName=$('#iceModeSource0528').value,{a,o,e,v,audit}=await getLive(),map=adjacency(a,adj);
   const refs=iceAuditMatches0528(a,o,audit),surface=iceSurfaceRemote0528(o,v);if(!refs||!refs.every(t=>audit.references.find(r=>r.uid===t.uid)?.parent===surface.surfaceUid))throw Error('Reference Points / parent not verified; Blend blocked');
   const progress=iceLineupProgress0532(a.result.stats,a.result.points,refs,audit);if(!previewOnly&&progress.some(r=>r.done!==r.total))throw Error('Сначала запиши все плановые точки: '+progress.filter(r=>r.done!==r.total).map(r=>r.name+' '+(r.done??'?')+'/'+r.total).join(', '));
   const seams=iceError0528(a);if(!previewOnly){if(seams.seams.some(s=>s.pass!==true))throw Error('Сначала измерь и подтверди все контрольные стыки');for(const [n,list] of map)for(const m of list)if(!seams.seams.some(s=>s.pass===true&&(s.a===n&&s.b===m||s.b===n&&s.a===m)))throw Error('Нет подтверждённого стыка '+n+' / '+m)}
   const rows=a.result.stats.map(s=>{const q=audit.projectors.filter(p=>p.name===s.name.toLowerCase()&&!p.error);if(q.length!==1)throw Error('Не прочитан '+s.name);return {...q[0],local:s.name}});
   if(rows.some(r=>!r.auto||r.lineups<Math.max(4,r.required)))throw Error('Не все проекторы откалиброваны QuickCal.');
   const mode=rows.find(r=>r.local===modeName);if(!mode)throw Error('Выбери проектор, вручную установленный в Exclude.');
   if(!confirm('Проверь реальные зоны перекрытия! Списки из проектной модели можно исправить вручную. '+mode.local+' установлен в Exclude в Designer? Будет применён прочитанный режим '+mode.blendMode+' ко всей группе.'))return;
   const byName=new Map(rows.map(r=>[r.local,r.uid])),payload={op:'iceBlend0528',identity:v.identity,...iceSurfaceRemote0528(o,v),position:o.pos.slice(),rotation:iceRotation0531(o),resolution:resolution(o),points:iceRefNames0528(a,o),modeSource:mode.uid,excludeMode:mode.blendMode,jobs:rows.map(r=>({uid:r.uid,include:map.get(r.local).map(n=>byName.get(n)),pointUids:a.result.points.filter(t=>t.projectors.includes(r.local)).map(t=>refs.find(p=>p.name.toLowerCase().endsWith('_'+t.id.toLowerCase())).uid)}))};
   const beforeLocal=JSON.stringify(a),beforeRevision=revision;const prev=await iceSend0528(e,{...payload,preview:true});if(prev.status!=='BLEND_PREVIEW'||!(/^[0-9a-f]{64}$/.test(prev.digest)))throw Error('Blend preflight: '+JSON.stringify(prev));
   if(previewOnly){await saveReportDisk('Ice_blend_preview_0532',{identity:v.identity,preview:prev,progress,seams});status('Blend preview: '+rows.length+' PJ · '+seams.passed+'/'+seams.seams.length+' контрольных стыков в допуске. Запись не выполнялась.');return}
   if(!confirm('Применить Dynamic Blend к '+rows.length+' проекторов с проверенными списками? Сохранённые snapshots не меняются, но живые маски пересчитаются.'))return;
   await saveReportDisk('Ice_blend_before_0528',{identity:v.identity,preview:prev});own();if(beforeRevision!==revision||beforeLocal!==JSON.stringify(a))throw Error('Локальные данные изменились; повтори preview');change(()=>a.locked=true);
   const r=await iceSend0528(e,{...payload,preview:false,expectedDigest:prev.digest,expected:prev.before.map(r=>({uid:r.uid,blend:r.blend,blendMode:r.blendMode,blendList:r.blendList}))});await saveReportDisk('Ice_blend_result_0528',{identity:v.identity,result:r});
   if(r.status!=='APPLIED')throw Error('Blend: '+JSON.stringify(r));
   status('Dynamic Blend применён по readback. Проверь белое / серое поле и контрольные C.');render()
  }
  function render(){
   const choices=project.objects.filter(iceEligible0528);if(!choices.some(o=>o.id===sid)){sid=choices[0]?.id||'';surfaceDefaults();readMap();draft=null;sig=null;manual=[];excluded=[]}
   const o=source(),saved=project.ice0528,lock=locked(),isSaved=!!saved&&saved.surfaceId===sid;
   const options=choices.map(o=>'<option value="'+safe(o.id)+'" '+(o.id===sid?'selected':'')+'>'+safe(o.name)+'</option>').join('');
   const pjs=o?icePJs0528(o):[],table=draft?'<div style="max-height:200px;overflow:auto"><table style="width:100%;font-size:12px"><tr><th>Projector</th><th>P</th><th>Edge</th><th>Shared</th><th>Span</th><th>Control</th><th>Check</th></tr>'+draft.stats.map(s=>'<tr><td>'+safe(s.name)+'</td><td>'+s.count+'</td><td>'+s.edge+'</td><td>'+s.shared+'</td><td>'+Math.round(s.span*100)+'%</td><td>'+s.control+'</td><td>'+safe(s.warning||'OK')+'</td></tr>').join('')+'</table></div>':'';
   const pts=draft?[...draft.points,...draft.checks]:[],control=saved?.result.checks||[],err=isSaved?iceError0528(saved):null;
   const liveRows=live?.projectors||[],auditRows=liveRows.map(r=>'<tr><td>'+safe(r.name)+'</td><td>'+safe(r.error?'API error':r.lineups+'/'+r.required)+'</td><td>'+safe(r.method||'')+'</td><td>'+safe(r.errors?.map(n=>Number(n).toFixed(2)).join(' / ')||r.error||'')+'</td><td>'+safe(String(r.blendMode??''))+'</td></tr>').join('');
   modal('Ice Calibration Studio · '+appVersion,
   '<p class="note">Метрический OBJ · точки на краю льда (без борта), общие P и независимые C · QuickCal · контроль · Dynamic Blend. Сетка отражает расчётную оптику, а не физически измеренное покрытие.</p>'+
   '<div class="section"><h3>1 · Arena / projectors</h3><div class="row"><select id="iceSurface0528" style="flex:1">'+options+'</select><button id="iceNew0528">+ Ice surface</button><button id="iceAssign0528">Assign visible PJ</button></div><div class="row"><button id="iceAutoLayout0529" class="primary">'+(pjs.length?'Auto Layout · расставить '+pjs.length+' PJ':'+ Projectors · Auto Layout')+'</button><button id="iceFeedAllocate0532">Allocate PJ feeds</button></div><p>'+pjs.length+' projectors → '+safe(o?.name||'нет поверхности')+'</p>'+
   '<div class="formgrid"><div><label>Corner radius (m)</label><input id="iceR0528" type="number" step=".1" value="'+cfg.radius+'"></div><div><label>Raster safety margin (%)</label><input id="iceMargin0528" type="number" min="0" max="20" value="'+(cfg.margin*100)+'"></div><div><label>Target lineup points / projector</label><input id="iceN0528" type="number" min="4" max="15" value="'+cfg.count+'"></div><div><label>Candidate step (m)</label><input id="iceSpacing0528" type="number" step=".1" value="'+cfg.spacing+'"></div></div><div class="row"><button id="iceCalc0528" class="primary">Calculate points + mesh</button><button id="iceSave0528">Commit as Screen2 OBJ</button></div></div>'+
   (draft?'<div class="section"><h3>2 · Marker map</h3><p><b>'+draft.points.length+' P · '+draft.checks.length+' C · '+draft.geometry.vertices.length+' vertices · '+(draft.coverage*100).toFixed(1)+'% estimated coverage</b></p>'+'<div class="row"><label>Map rotation<select id="iceMapAngle0530"><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label><label>Projector filter<select id="iceMapPJ0530"><option value="">All PJ</option>'+draft.stats.map(t=>'<option value="'+safe(t.name)+'">'+safe(t.name)+'</option>').join('')+'</select></label><label><input id="iceMirrorX0532" type="checkbox"> Mirror X ↔</label><label><input id="iceMirrorY0532" type="checkbox"> Mirror Y ↕</label><button id="iceMapReset0532">Reset view</button></div><div id="iceMapView0530">'+iceSVG0528(draft,true,mapAngle,mapFilter,mirrorX,mirrorY)+'</div>'+table+'<p class="note">6–12 P обычно; для плоского льда выбор алгоритма / фиксированного throw ratio проверяется в Designer. Не выравнивай C в QuickCal. Покрытие — численная оценка; маркеры на скруглённых участках привязаны к аппроксимированному контуру.</p><div class="row"><button id="iceObj0528">OBJ</button><button id="iceCsv0528">CSV</button><label>Порядок разметки <select id="iceFieldOrder0533"><option value="install">Монтажный</option><option value="zone">По зонам</option><option value="id">По ID</option></select></label><button id="iceMap0528" class="primary">Монтажная карта / Print</button><button id="iceFieldCsv0533">Монтажный CSV</button><button id="iceDebugMap0533">Debug print</button><button id="iceJson0528">Plan JSON</button><button id="iceMedia0528">Test PNGs</button></div></div>':'')+
   '<details class="section"><summary>3 · Measured points / tape calculator</summary><p class="note">A и B — середины торцов льда; +Y — сторона локальной оси Y (см. World XYZ). Две рулетки от A/B, либо введи координаты прямо.</p><div class="formgrid"><div><label>Distance A (m)</label><input id="iceDA0528" type="number" step=".001" value="0"></div><div><label>Distance B (m)</label><input id="iceDB0528" type="number" step=".001" value="0"></div><div><label>Side</label><select id="iceSide0528"><option value="1">+ local Y</option><option value="-1">− local Y</option></select></div><div><button id="iceMeasure0528">Compute XY</button></div><div><label>Local X (m)</label><input id="iceX0528" type="number" step=".001" value="0"></div><div><label>Local Y (m)</label><input id="iceY0528" type="number" step=".001" value="0"></div></div><div class="row"><button id="iceAdd0528">Add measured + recalc</button><select id="iceRemoveID0528">'+pts.map(t=>'<option value="'+safe(t.id)+'">'+safe(t.id+' '+t.local.map(n=>n.toFixed(2)).join(' / '))+'</option>').join('')+'</select><button id="iceRemove0528">Exclude + recalc</button></div></details>'+
   '<div class="section"><h3>4 · Designer / QuickCal</h3><div class="formgrid"><div><label>Director IPv4</label><input id="iceHost0528" value="'+safe(ep.host)+'"></div><div><label>API port</label><input id="icePort0528" type="number" value="'+ep.port+'"></div></div><div class="row"><button id="iceAudit0528">Read calibration</button><button id="iceRefs0528">Transfer P (preview)</button><button id="iceRemote0528">Export tablet controller</button></div><p class="note">Создание ReferencePoint проверяет вершины существующего Screen2, координаты и UID. API и версия определяются при Read calibration; неизвестные возможности блокируются. Controller — HTML для локальной сети; изменения QuickCal отправляются только по явной команде.</p><p><b>Calibration Lock: '+(lock?'ON':'OFF')+'</b> <button id="iceLock0528">'+(lock?'Unlock planning':'Lock calibration')+'</button></p>'+
   (auditRows?'<div style="max-height:180px;overflow:auto"><table style="width:100%;font-size:12px"><tr><th>PJ</th><th>Lineups</th><th>Method</th><th>Errors (px / API)</th><th>Blend mode</th></tr>'+auditRows+'</table></div>':'')+'</div>'+
   '<details class="section"><summary>5 · Seam verification / Dynamic Blend</summary><p class="note">Для каждой C измерь отклонение реального перекрестия от физической точки по двум локальным осям в миллиметрах, отдельно для каждого PJ. Это независимый тест, не RMS QuickCal.</p><div class="formgrid"><div><label>Control marker</label><select id="iceCheckID0528">'+control.map(t=>'<option value="'+safe(t.id)+'">'+safe(t.id)+'</option>').join('')+'</select></div><div><label>Projector</label><select id="iceCheckPJ0528"></select></div><div><label>ΔX (mm)</label><input id="iceDX0528" type="number" value="0"></div><div><label>ΔY (mm)</label><input id="iceDY0528" type="number" value="0"></div></div><div class="row"><button id="iceCheckSave0528">Save measurement</button><button id="iceCheckReport0528">Export seam report</button><label>Допуск (мм)<input id="iceTol080" type="number" min="1" max="100" step="1" value="'+(err?.toleranceMm??20)+'"></label><button id="iceTolSave080">Сохранить допуск</button></div><p>'+ (err?err.measured+'/'+err.seams.length+' fully measured · '+err.partial+' partial · '+err.passed+' pass · '+err.failed+' exceed '+err.toleranceMm+' mm':'No saved plan')+'</p>'+(err?'<div style="max-height:180px;overflow:auto"><table style="width:100%;font-size:12px"><tr><th>Seam</th><th>Checks</th><th>Max mm</th><th>Result</th></tr>'+err.seams.map(s=>'<tr><td>'+safe(s.a+' / '+s.b)+'</td><td>'+s.errors.length+'/'+s.checks.length+'</td><td>'+(s.max===null?'—':s.max.toFixed(1))+'</td><td>'+(s.pass===true?'PASS':s.pass===false?'FAIL':'Pending')+'</td></tr>').join('')+'</table></div>':'')+
   '<label>Blend neighbours — review actual overlap, symmetric list, ≤11 neighbours each</label><textarea id="iceAdj0528" rows="5" style="width:100%">'+safe((draft?.neighbours||[]).map(r=>r.name+'='+r.include.join(',')).join('\n'))+'</textarea><label>Reference projector manually set to Exclude in Designer</label><select id="iceModeSource0528">'+(draft?.stats||[]).map(t=>'<option>'+safe(t.name)+'</option>').join('')+'</select><div class="row"><button id="iceBlendPreview0532">Blend preview only</button><button id="iceBlend0528">Preview &amp; apply Dynamic Blend</button></div></details><pre id="iceStatus0528" style="white-space:pre-wrap;max-height:130px;overflow:auto">'+safe(log)+'</pre>',null,'Close');
   const on=(id,fn)=>{const b=$('#'+id);if(b)b.onclick=action(fn)};
   document.getElementById('iceSurface0528').hyPlan=draft;$('#iceSurface0528').onchange=()=>{if(lock){$('#iceSurface0528').value=sid;status('План защищён; используй копию.');return}sid=$('#iceSurface0528').value;surfaceDefaults();readMap();draft=null;sig=null;manual=[];excluded=[];render()};
   for(const id of ['iceR0528','iceMargin0528','iceN0528','iceSpacing0528']){$('#'+id).disabled=lock;$('#'+id).onchange=()=>{cfg={...cfg,radius:val('iceR0528'),margin:val('iceMargin0528')/100,count:Math.round(val('iceN0528')),spacing:val('iceSpacing0528')};if(!lock){draft=null;sig=null;status('Настройки изменились. При сохранении сетка будет пересчитана.')}};}
   on('iceNew0528',()=>{if(lock)throw Error('Сначала копия / unlock');modal('New ice surface','<div class="formgrid"><label>Name<input id="iceNewName0528" value="'+safe(uniqueSurface054('ICE'))+'"></label><label>Length (m)<input id="iceNewW0528" type="number" value="60"></label><label>Width (m)<input id="iceNewH0528" type="number" value="30"></label><label>Raster W<input id="iceNewPX0528" type="number" value="3840"></label><label>Raster H<input id="iceNewPY0528" type="number" value="1920"></label></div>',()=>{const n=validSurfaceName054($('#iceNewName0528').value),w=val('iceNewW0528'),h=val('iceNewH0528'),pxW=val('iceNewPX0528'),pxH=val('iceNewPY0528');if(project.objects.some(o=>o.name.toLowerCase()===n.toLowerCase())||![w,h].every(n=>n>=.1&&n<=500)||![pxW,pxH].every(n=>Number.isInteger(n)&&n>0&&n<=32768))throw Error('Invalid dimensions / duplicate name');const p=make('surface',n,{width:w,height:h,pxW,pxH,rot:[-90,0,0]});change(()=>{project.objects.push(p);project.target=p.id;selected=p.id});$('#modal').close();openIce0528();return false},'Create')});
   on('iceAssign0528',()=>{if(lock||!o)throw Error('Выбери незаблокированный лёд');if(confirm('Назначить все видимые проекторы только на '+o.name+'? Другие цели этих проекторов будут заменены локально.')){change(()=>project.objects.filter(p=>p.visible&&p.type==='projector').forEach(p=>p.targetIds058=[o.id]));draft=null;sig=null;render()}});
   on('iceAutoLayout0529',autoLayout0529);on('iceFeedAllocate0532',allocateFeeds0532);on('iceCalc0528',calculate);on('iceSave0528',commit);
   if(draft){const a=$('#iceMapAngle0530'),p=$('#iceMapPJ0530'),x=$('#iceMirrorX0532'),y=$('#iceMirrorY0532');a.value=String(mapAngle);p.value=mapFilter;x.checked=mirrorX;y.checked=mirrorY;if(p.value!==mapFilter)mapFilter='';const repaint=()=>{mapAngle=Number(a.value);mapFilter=p.value;mirrorX=x.checked;mirrorY=y.checked;storeMap();$('#iceMapView0530').innerHTML=iceSVG0528(draft,true,mapAngle,mapFilter,mirrorX,mirrorY)};a.onchange=p.onchange=x.onchange=y.onchange=repaint;$('#iceMapReset0532').onclick=()=>{a.value='0';p.value='';x.checked=y.checked=false;repaint()}}
   on('iceObj0528',()=>download(iceName0528(o.name)+'_calibration.obj',iceM0528.obj(ensureDraft().geometry),'text/plain'));
   on('iceCsv0528',()=>download(iceName0528(o.name)+'_markers.csv',iceCSV0528(ensureDraft()),'text/csv'));
   const fieldOrder=()=>$('#iceFieldOrder0533')?.value||'install';
   on('iceMap0528',()=>download(iceName0528(o.name)+'_field_map_0533.html',iceFieldHTML0533(ensureDraft(),o.name,mapAngle,mirrorX,mirrorY,fieldOrder()),'text/html'));
   on('iceFieldCsv0533',()=>download(iceName0528(o.name)+'_field_markers.csv',iceFieldCSV0533(ensureDraft(),fieldOrder()),'text/csv'));
   on('iceDebugMap0533',()=>download(iceName0528(o.name)+'_debug_marker_map.html',iceMapHTML0528(ensureDraft(),o.name,mapAngle,mirrorX,mirrorY),'text/html'));
   on('iceJson0528',()=>download(iceName0528(o.name)+'_calibration.json',JSON.stringify({name:o.name,position:o.pos,rotation:o.rot,plan:ensureDraft()},null,2),'application/json'));
   on('iceMedia0528',()=>{const {a,o}=savedCurrent();iceTestMedia0528(o,a.result);status('Тестовые PNG в Media Library')});
   on('iceMeasure0528',()=>{const i=config(),p=iceM0528.measure([-i.wh[0]/2,0],[i.wh[0]/2,0],val('iceDA0528'),val('iceDB0528'),val('iceSide0528'));$('#iceX0528').value=p[0].toFixed(4);$('#iceY0528').value=p[1].toFixed(4);status('Measured local XY: '+p.map(n=>n.toFixed(4)).join(' / '))});
   on('iceAdd0528',()=>{if(lock)throw Error('План защищён');const p=[val('iceX0528'),val('iceY0528')];if(!p.every(Number.isFinite))throw Error('Invalid XY');manual.push(p);try{calculate()}catch(e){manual.pop();throw e}});
   on('iceRemove0528',()=>{if(lock)throw Error('План защищён');const id=$('#iceRemoveID0528').value,t=pts.find(t=>t.id===id);if(!t)throw Error('Нет точки');manual=manual.filter(p=>iceM0528.dist(p,t.local)>.001);excluded.push(t.local);calculate()});
   on('iceAudit0528',audit);on('iceRefs0528',refs);on('iceBlend0528',()=>blend(false));on('iceBlendPreview0532',()=>blend(true));
   on('iceRemote0528',async()=>{const {a,o,e,audit}=await getLive();const refs=iceAuditMatches0528(a,o,audit);if(!refs)throw Error('Сначала Transfer P и подтверждение всех координат.');change(()=>a.locked=true);const data=iceRemoteData0528(a,o,audit,refs,e);download(iceName0528(o.name)+'_QuickCal_Remote.html',iceRemoteHTML0528(data),'text/html');status('HTML экспортирован. Открой в браузере планшета на монтажной сети / как Designer plugin.');render()});
   on('iceLock0528',()=>{if(!saved)throw Error('Сначала Commit');if(lock&&!confirm('Разблокировать план локально? QuickCal в Designer не сбрасывается. Рекомендуется работать на копии.'))return;change(()=>saved.locked=!lock);render()});
   const cp=$('#iceCheckID0528'),pj=$('#iceCheckPJ0528');
   function fillP(){const t=control.find(t=>t.id===cp.value);pj.innerHTML=(t?.projectors||[]).map(n=>'<option>'+safe(n)+'</option>').join('');fillV()}
   function fillV(){const q=saved?.measurements?.[cp.value]?.[pj.value];$('#iceDX0528').value=q?.[0]??0;$('#iceDY0528').value=q?.[1]??0}
   cp.onchange=fillP;pj.onchange=fillV;fillP();
   on('iceCheckSave0528',()=>{const {a}=savedCurrent(),t=control.find(t=>t.id===cp.value),n=pj.value,xy=[val('iceDX0528'),val('iceDY0528')];if(!t?.projectors.includes(n)||xy.some(v=>!Number.isFinite(v)||Math.abs(v)>100000))throw Error('Invalid control measurement');change(()=>{a.measurements=a.measurements||{};a.measurements[t.id]={...a.measurements[t.id],[n]:xy}});status('Измерение сохранено');render()});
   on('iceTolSave080',()=>{const {a}=savedCurrent(),n=val('iceTol080');if(!Number.isFinite(n)||n<1||n>100)throw Error('Допуск: 1–100 мм');change(()=>a.toleranceMm080=n);render()});
   on('iceCheckReport0528',()=>{const {a}=savedCurrent();download('Ice_seam_report_0528.json',JSON.stringify({report:iceError0528(a),measurements:a.measurements,quickcal:a.lastAudit},null,2),'application/json')});
  }
  render()
 }
 function installIce0528(){
  const previous=loadProject;
  loadProject=function(raw){const src=JSON.parse(raw),p=previous(raw),a=src.ice0528;
   if(a?.schema===1&&p.objects.some(o=>o.id===a.surfaceId&&o.type==='model')&&a.cfg&&a.result&&Array.isArray(a.result.points)&&a.result.points.length<=300&&Array.isArray(a.result.stats)&&a.result.stats.length<=64&&Array.isArray(a.result.checks)&&Array.isArray(a.result.geometry?.vertices)&&Array.isArray(a.result.geometry?.uvs)&&Array.isArray(a.result.geometry?.faces)&&typeof a.signature==='string'){p.ice0528=clone(a);if(src.target===a.surfaceId)p.target=a.surfaceId}
   return p
  };
  const oldPlane=targetPlane;targetPlane=function(id=project.target){const o=project.objects.find(x=>x.id===id),a=project.ice0528;if(o?.type==='model'&&a?.surfaceId===id){const f=iceFrame0528(o);return {t:o,u:f.u,v:f.v,n:cross(f.u,f.v),w:a.cfg.w*o.scale,h:a.cfg.h*o.scale}}return oldPlane(id)};
  const button=document.createElement('button');button.id='iceStudio0528';button.textContent='Ice Calibration';button.title='Ice Calibration Studio · OBJ, QuickCal, Blend';button.onclick=openIce0528;
  const host=$('.global-tools')||$('header');if(host&&!$('#iceStudio0528'))host.append(button);
  const old=renderInspector;renderInspector=function(){old.apply(this,arguments);const o=obj(),el=$('#inspector');if(!o||!el||!iceEligible0528(o)&&!iceLocked0528(o))return;const d=document.createElement('div');d.innerHTML=block('Ice Calibration','<button id="iceInspector0528" class="wide">Open Ice Calibration Studio</button>'+(iceLocked0528(o)?'<p class="note">Calibration Lock ON — pose sync protected.</p>':''));el.prepend(d);$('#iceInspector0528').onclick=openIce0528};
 }

 try{installIce0528()}catch(e){console.error('Ice Calibration Studio initialization',e)}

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


 function migrateFeeds062(raw,p){
  const source=typeof raw==='string'?JSON.parse(raw):raw;
  const prior=new Map(source.objects.map(o=>[o.id,o])),objects=new Map(p.objects.map(o=>[o.id,o]));
  for(const o of p.objects){const x=prior.get(o.id);if(o.type==='mask'&&x?.feedRole062==='led')o.feedRole062='led'}
  const valid=t=>t&&typeof t.key==='string'&&t.key.length<=200&&objects.has(t.id)&&[t.sx,t.sy,t.w,t.h,t.x,t.y,t.fullW,t.fullH].every(Number.isSafeInteger)&&t.sx>=0&&t.sy>=0&&t.w>0&&t.h>0&&t.x>=0&&t.y>=0&&t.fullW>0&&t.fullH>0&&t.sx+t.w<=t.fullW&&t.sy+t.h<=t.fullH&&(t.out===null||Number.isSafeInteger(t.out)&&t.out>=0);
  const clean=t=>Object.fromEntries(['key','id','sx','sy','w','h','x','y','out','fullW','fullH'].map(k=>[k,t[k]]));
  const seen=new Set(),review=[];
  if(Array.isArray(source.feedLayout))p.feedLayout=validateStoredLayout(source.feedLayout,p);
  for(const t of [...(Array.isArray(source.feedReview062)?source.feedReview062.slice(0,12000):[]),...(Array.isArray(source.feedLayout)?source.feedLayout.slice(0,12000).filter(t=>!isFeedSource(objects.get(t?.id))):[])]){
   if(valid(t)&&!seen.has(t.key)&&review.length<12000){seen.add(t.key);review.push(clean(t))}
  }
  if(review.length)p.feedReview062=review;
  return p
 }
 function installFeedMigration062(){
  const previous=loadProject;loadProject=function(raw){return migrateFeeds062(raw,previous(raw))};
  const inspect=renderInspector;renderInspector=function(){inspect.apply(this,arguments);const o=obj();if(o?.type!=='mask')return;const el=$('#inspector');if(!el)return;const d=document.createElement('section');d.className='section';
   d.innerHTML='<h3>Физический выход</h3><select id="maskRole062"><option value="mask">Только маска / поверхность</option><option value="led">Экран LED из PNG</option></select><p class="note">Маска не занимает выход, пока явно не назначена экраном LED.</p>';
   el.prepend(d);const sel=d.querySelector('select');sel.value=o.feedRole062==='led'?'led':'mask';sel.onchange=()=>{if(!confirm('Изменить назначение только в локальном проекте?')){sel.value=o.feedRole062==='led'?'led':'mask';return}change(()=>{if(sel.value==='led')o.feedRole062='led';else delete o.feedRole062})};
  };
 }
 try{installFeedMigration062()}catch(e){console.error('Feeds migration initialization',e)}

 // D3PB_ENGINEERING_BATCH_BEGIN
 // Read-only checks; never imply that a calculated or API-read result is a physical test.
 function parseArithmetic064(input){
  const text=String(input).trim().replace(/,/g,'.');if(!text||text.length>120||/[^0-9.()+*/%\s-]/.test(text))throw Error('Введите арифметическое выражение');
  let i=0,depth=0;
  const space=()=>{while(i<text.length&&/\s/.test(text[i]))i++};
  const atom=()=>{space();if(++depth>24)throw Error('Слишком много вложений');let n,c=text[i];if(c==='+'||c==='-'){i++;n=(c==='-'?-1:1)*atom()}else if(c==='('){i++;n=sum();space();if(text[i++]!==')')throw Error('Нужна закрывающая скобка')}else{const m=text.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);if(!m)throw Error('Ожидается число');i+=m[0].length;n=Number(m[0])}depth--;return n};
  const product=()=>{let n=atom();for(;;){space();const c=text[i];if(!['*','/','%'].includes(c))return n;i++;const v=atom();n=c==='*'?n*v:c==='/'?n/v:n%v;if(!Number.isFinite(n))throw Error('Деление на ноль или переполнение')}};
  const sum=()=>{let n=product();for(;;){space();const c=text[i];if(c!=='+'&&c!=='-')return n;i++;const v=product();n=c==='+'?n+v:n-v}};
  const n=sum();space();if(i!==text.length||!Number.isFinite(n))throw Error('Некорректный результат');return n
 }
 function localProduction070(p,pack){
  const rows=[],add=(area,status,message)=>rows.push({area,status,message});
  const objects=new Map(p.objects.map(o=>[o.id,o])),names=new Set(),media=new Set((p.media||[]).map(a=>a.id));
  for(const o of p.objects){
   const name=String(o.name||'').trim().toLowerCase();if(!name||names.has(name))add('Stage','BLOCK','Пустое или повторное имя: '+o.name);names.add(name);
   if(o.type==='projector'&&Array.isArray(o.targetIds058)&&o.targetIds058.some(id=>!objects.has(id)))add('Stage','BLOCK','Отсутствует цель: '+o.name);
   if(o.type==='model'&&o.mapped&&!o.hasUV)add('Mapping','BLOCK','Нет полной UV: '+o.name);
   for(const r of o.contentMap||[])if(!media.has(r.assetId))add('Mapping','BLOCK','Отсутствует PNG для '+o.name);
  }
  for(const t of pack.unplaced||[])add('Feeds','BLOCK',t.name+' · '+t.reason);
  for(const v of pack.warnings||[])add('Feeds','WARN',v);
  if(p.feedReview062?.length)add('Feeds','WARN','Архив прежних назначений: '+p.feedReview062.length+'; требуется сверка');
  const a=p.ice0528;
  add('Калибровка',a?'INFO':'UNKNOWN',a?(a.locked?'План защищён':'План не защищён'):'План льда отсутствует');
  add('Designer','UNKNOWN','Удалённые ресурсы, реальные выходы и калибровка не проверены');
  add('Dynamic Blend','UNKNOWN','Физические стыки и яркость не измерены');
  return {schema:1,scope:'local-read-only',checkedAt:new Date().toISOString(),projectName:p.name,rows,outputs:{used:pack.outs.filter(o=>o.items.length).length,total:pack.outs.length},blocked:rows.filter(r=>r.status==='BLOCK').length}
 }
 function technicalDiff070(local,remote){
  if(!Array.isArray(remote?.identity)||!Array.isArray(remote?.stage))throw Error('Не подтверждён снимок Designer');
  const normalize=n=>String(n||'').replace(/\\/g,'/').split('/').pop().replace(/\.apx$/i,'').toLowerCase();
  return local.objects.filter(o=>o.visible!==false).map(o=>{
   const matches=remote.stage.filter(r=>normalize(r.name)===normalize(o.name));
   const protectedObject=!!local.ice0528?.locked&&(local.ice0528.surfaceId===o.id||local.ice0528.result?.stats?.some(s=>s.id===o.id))||!!local.universalCal090?.locks?.length&&(local.universalCal090.target===o.id||local.universalCal090.locks.includes(o.id));
   const expected=stageKind0517(o);
   const state=protectedObject?'PROTECTED':!expected?'UNSUPPORTED':matches.length>1?'CONFLICT':!matches.length?'MISSING':!matches[0].uid||!matches[0].path||matches[0].kind!==expected?'CONFLICT':'VERIFY';
   return {name:o.name,id:o.id,state,expected,remoteUid:matches.length===1?matches[0].uid:null,note:state==='VERIFY'?'Совпадение имени/типа не доказывает совпадение геометрии или UID.':''}
  })
 }
 async function readTechnical070(send,local){
  const first=await send({op:'probe'});if(first.status!=='OK'||!Array.isArray(first.identity)||first.identity.length!==3||!first.identity.every(Boolean)||!Array.isArray(first.stage))throw Error('Stage недоступен');
  const feeds=await send({op:'feedInventory0534'}),last=await send({op:'probe'});
  if(feeds.status!=='OK'||!Array.isArray(feeds.machines)||last.status!=='OK'||JSON.stringify(first.identity)!==JSON.stringify(feeds.identity)||JSON.stringify(first.identity)!==JSON.stringify(last.identity)||JSON.stringify(first.stage)!==JSON.stringify(last.stage))throw Error('Снимок не согласован; повтори чтение');
  return {schema:1,scope:'technical-inventory-only',identity:first.identity,stage:first.stage,machines:feeds.machines,diff:technicalDiff070(local,first),limitations:['Mapping не выгружен','Геометрия FeedRect не выгружена','Геометрия объектов не восстановлена','Видео и аудио не читались']}
 }
 async function readTechnical080(send,local){
  const first=await send({op:'feedInventory0534'});
  if(first.status!=='OK'||!Array.isArray(first.identity)||first.identity.length!==3||!first.identity.every(Boolean)||!Array.isArray(first.machines))throw Error('Designer inventory недоступен');
  const snapshot=await send({op:'technicalRead080',identity:first.identity.slice()});
  const last=await send({op:'feedInventory0534'});
  if(!['OK','PARTIAL'].includes(snapshot.status)||last.status!=='OK'||JSON.stringify(first.identity)!==JSON.stringify(snapshot.identity)||JSON.stringify(first.identity)!==JSON.stringify(last.identity)||JSON.stringify(first.machines)!==JSON.stringify(last.machines))throw Error('Снимок не согласован; повтори чтение');
  if(!['stage','mappings','machines','errors','limitations'].every(k=>Array.isArray(snapshot[k])))throw Error('Неполный контракт технического снимка');
  return {schema:2,scope:'technical-read-only',status:snapshot.status,identity:snapshot.identity,stage:snapshot.stage,mappings:snapshot.mappings,machines:snapshot.machines,activeFeed:snapshot.activeFeed??null,errors:snapshot.errors,limitations:snapshot.limitations,diff:technicalDiff070(local,snapshot)}
 }
 function openTechnicalSnapshot070(){
  let ep={host:'',port:80};try{Object.assign(ep,JSON.parse(localStorage.getItem('d3pb-endpoint')||'{}'))}catch{}
  modal('Импорт из Designer · только чтение','<p>Чтение Stage, Mapping и исходных FeedRect. Без медиа и записи в Designer. Сохраняет новый .d3pb и исходные технические данные. Неподдерживаемые параметры отмечаются в отчёте.</p><label>IPv4</label><input id="snapHost070" value="'+safe(ep.host)+'"><label>Port</label><input id="snapPort070" type="number" value="'+safe(ep.port)+'"><button id="snapRead070">Прочитать</button><pre id="snapReport070" style="white-space:pre-wrap"></pre><label>Единицы source screenRect (только после проверки)</label><select id="snapUnits080"><option value="unknown">Не подтверждены · оставить исходные FeedRects</option><option value="pixels">Пиксели</option><option value="normalized">Нормализованные 0–1</option></select><button id="snapSave070" disabled>Снимок JSON</button><button id="snapImport080" disabled>Сохранить новый .d3pb</button>',null,'Закрыть');
  const owner=project,read=$('#snapRead070'),report=$('#snapReport070'),save=$('#snapSave070'),imp=$('#snapImport080');let result=null;
  read.onclick=async()=>{read.disabled=true;save.disabled=true;imp.disabled=true;result=null;try{const host=$('#snapHost070').value.trim(),port=Number($('#snapPort070').value);if(!host||!Number.isInteger(port)||port<1||port>65535)throw Error('Проверь адрес и порт');const e={host,port},revisionBefore=revision;const r=await readTechnical080(q=>iceSend0528(e,q),owner);if(owner!==project||revisionBefore!==revision||!report.isConnected)throw Error('Локальный проект или окно изменились; повтори чтение');result=r;report.textContent=r.status+' · Stage: '+r.stage.length+' · Mapping: '+r.mappings.length+' · Machine: '+r.machines.length+'\n'+r.diff.map(x=>x.state+' · '+x.name).join('\n')+'\n'+r.errors.map(x=>x.where+' · '+x.message).join('\n')+'\n'+r.limitations.join('\n');save.disabled=false;imp.disabled=false}catch(e){report.textContent=e.message}finally{read.disabled=false}};
  save.onclick=()=>{if(result)originalDownload('designer_technical_snapshot.json',JSON.stringify(result,null,2),'application/json')};
  imp.onclick=async()=>{if(!result||!report.isConnected)return;imp.disabled=true;try{
   const p=reverseTechnical080(result,$('#snapUnits080').value),issues=p.technicalImport080.issues.filter(x=>x.status!=='IMPORTED');
   // Round trip through the real project loader before saving. Keep the current
   // project and its identity untouched, even if a save fails.
   const copy=loadProject(JSON.stringify(p));
   const names=new Set(db?(await dbGet300('v300:index')||[]).map(x=>x.name.toLowerCase()):[]);
   if(localDesktop)for(const row of (await workspace('projectList')).projects||[])names.add(row.name.toLowerCase());
   const base=copy.name;let n=1;while(names.has(copy.name.toLowerCase())){const suffix=' '+(++n);copy.name=base.slice(0,100-suffix.length)+suffix}
   if(copy.objects.length!==p.objects.length||!copy.technicalImport080||JSON.stringify(copy.feedLayout)!==JSON.stringify(p.feedLayout))throw Error('Проверка формата .d3pb не пройдена');
   if(!confirm('Сохранить отдельный проект: '+copy.objects.length+' объектов, '+copy.feedLayout.length+' Feeds, '+issues.length+' ограничений? Исходный проект не изменяется.'))return;
   if(localDesktop){const saved=await saveDisk(snapshotDisk(copy),true,false,true);if(saved.status!=='SAVED'||saved.verified!==true)throw Error('Новый файл не подтверждён; сохранение остановлено');report.textContent='Новый проект: '+saved.path+'\n'+issues.map(x=>x.area+' · '+x.name+' · '+x.message).join('\n')}
   else{originalDownload(copy.name+'.d3pb',JSON.stringify(copy,null,2),'application/json');report.textContent='Файл выгружен. Ограничения: '+issues.length}
  }catch(e){report.textContent=e.message}finally{if(imp.isConnected)imp.disabled=false}};
 }
 function installEngineering070(){
  const style=document.createElement('style');style.textContent='.tlZoom064{overflow-x:auto;max-width:100%}';document.head.append(style);
  workspaceUI080.showFeedArchive=()=>{const rows=project.feedReview062||[];if(!rows.length){say('Нет прежних назначений для сверки.','good');return}modal('Архив прежних Feeds','<p>Не используется в автоматической раскладке. Проверь назначение объекта; старые координаты сохранены для ручной сверки.</p><pre style="white-space:pre-wrap">'+safe(rows.map(t=>(project.objects.find(o=>o.id===t.id)?.name||t.id)+' · '+(t.out===null?'не назначен':'Out '+(t.out+1))+' · '+t.w+'×'+t.h).join('\n'))+'</pre><button id="archive062">Выгрузить JSON</button>',null,'Закрыть');$('#archive062').onclick=()=>download('feeds_review.json',JSON.stringify(rows,null,2),'application/json')};
  workspaceUI080.showSeamsReport=()=>{try{const {a}=iceCurrent0528(),r=iceError0528(a);modal('Контроль стыков · локальные измерения','<p>Допуск '+r.toleranceMm+' мм · измерено '+r.measured+' · частично '+r.partial+' · OK '+r.passed+' · FAIL '+r.failed+'</p><pre style="white-space:pre-wrap">'+safe(r.seams.map(s=>s.a+' / '+s.b+' · '+(s.pass===null?'не проверен':s.pass?'PASS':'FAIL')+' · '+(s.max===null?'—':s.max.toFixed(1)+' мм')+' · '+s.errors.length+'/'+s.checks.length).join('\n'))+'</pre><p>Фотометрия и реальные стыки требуют проверки на оборудовании.</p><button id="seamReport070">JSON</button>',null,'Закрыть');$('#seamReport070').onclick=()=>download('seam_check.json',JSON.stringify(r,null,2),'application/json')}catch(e){say(e.message,'warn')}};
  workspaceUI080.locked=()=>!!project.ice0528?.locked;
  workspaceUI080.dirty=()=>dirty;
  const originalShow=renderShow;let zoom=1,scroll=0;renderShow=function(){const old=$('.tlZoom064');if(old)scroll=old.scrollLeft;originalShow.apply(this,arguments);const grid=$('.tlgrid');if(!grid)return;const wrap=document.createElement('div');wrap.className='tlZoom064';grid.before(wrap);wrap.append(grid);grid.style.minWidth=(zoom*100)+'%';wrap.scrollLeft=scroll;const controls=document.createElement('div');controls.className='row';const label=document.createElement('span');label.textContent='Масштаб времени: '+zoom+'×';controls.append(label);for(const [txt,n] of [['−',.5],['+',2],['Вписать',0]]){const b=document.createElement('button');b.textContent=txt;b.onclick=()=>{zoom=n?Math.max(1,Math.min(16,zoom*n)):1;renderShow()};controls.append(b)}wrap.before(controls)};
 }
 try{installEngineering070()}catch(e){console.error('Engineering batch initialization',e)}
 const renderLayerOrder080=renderShow;
 renderShow=function(){renderLayerOrder080.apply(this,arguments);const tl=showData().timelines.find(x=>x.id===activeTL);if(!tl)return;
 let source=null;for(const row of $$('.tlrow')){const label=row.querySelector('span'),id=row.querySelector('[data-clip]')?.dataset.clip;if(!label||!id)continue;
 label.draggable=true;label.style.cursor='grab';label.title='Перетащить слой';
 label.ondragstart=e=>{source=id;e.dataTransfer.setData('application/x-d3-layer',id);e.dataTransfer.effectAllowed='move'};
 label.ondragend=()=>{source=null};
 row.addEventListener('dragover',e=>{if(source&&source!==id){e.preventDefault();e.dataTransfer.dropEffect='move'}});
 row.addEventListener('drop',e=>{if(!source||source===id||activeTL!==tl.id)return;e.preventDefault();e.stopPropagation();const a=tl.clips.findIndex(x=>x.id===source),b=tl.clips.findIndex(x=>x.id===id);if(a<0||b<0)return;change(()=>{const [clip]=tl.clips.splice(a,1);tl.clips.splice(b,0,clip)});source=null;renderShow()});
 }};
 // D3PB_ENGINEERING_BATCH_END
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
  const allowed=new Set('uid path name kind resolution position rotation scale parent mesh meshPath vertices world uv topology note triangleCount faces aim throw shift screens calibrationProtected maskPath mode filtering clipOutsideRegion feed hostname role heads head rects rect screenRect sourceUid sourcePath outputRect locked contentMode where message size anchor lock pixelBorder eyePoint combineScreens enableWarp followCamera'.split(' '));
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
  // Native axis-aligned rectangle only. Verify each local corner, UV and
  // world point before representing the primitive as an editable surface.
  const nativePlane=r=>{
   const m=r.mesh;
   if(!['surface','led'].includes(r.kind)||m?.topology!=='NATIVE_RECTANGLE'||m.meshPath!=='objects/mesh/rectangle.apx'||m.triangleCount!==2||!Array.isArray(m.vertices)||m.vertices.length!==4)return false;
   if(!technicalVector080(r.position,3)||!technicalVector080(r.rotation,3)||!r.rotation.every(x=>x===0)||!technicalVector080(r.scale,3)||r.scale.slice(0,2).some(x=>x<.1||x>500))return false;
   const near=(a,b)=>technicalVector080(a,b.length)&&a.every((x,i)=>Math.abs(x-b[i])<1e-5);
   return [[0,0],[1,0],[0,1],[1,1]].every(([u,v])=>{
    const pt=[u-.5,.5-v,0],world=pt.map((x,i)=>r.position[i]+r.scale[i]*x);
    return m.vertices.some(x=>x&&near(x.position,pt)&&near(x.uv,[u,v])&&near(x.world,world))
   })
  };
  const validModel=r=>{
   const m=r.mesh;
   return ['INDEX_TRIPLES','VERIFIED_OBJ'].includes(m?.topology)&&Array.isArray(m.vertices)&&m.vertices.length>0&&m.vertices.length<=50000&&Array.isArray(m.faces)&&m.faces.length>0&&m.faces.length<=40000&&m.faces.length===m.triangleCount&&m.vertices.every(v=>technicalVector080(v.world,3)&&technicalVector080(v.uv,2))&&m.faces.every(f=>Array.isArray(f)&&f.length===3&&new Set(f).size===3&&f.every(i=>Number.isInteger(i)&&i>=0&&i<m.vertices.length))
  };
  for(const r of stage){
   const name=typeof r?.name==='string'?r.name:'';
   if(!technicalResource080(r)||stage.filter(t=>t?.uid===r.uid).length!==1||seen.has(r.uid)||!name.trim()||name.length>100||names.has(name.toLowerCase())||!technicalRaster080(r.resolution)||p.objects.length>=1500){row('Stage','CONFLICT',name,'UID, имя, растр или лимит — сохранено в исходном снимке');continue}
   seen.add(r.uid);names.add(name.toLowerCase());let o;
   if(nativePlane(r)){
    if(r.kind==='led'){
     o=make('led',name,{cols:1,rows:1,cabW:r.scale[0]*1000,cabH:r.scale[1]*1000,pos:r.position.slice(),rot:[0,0,0],scale:1,pxW:r.resolution[0],pxH:r.resolution[1]});
     row('Stage','PARTIAL',name,'LED импортирован единым полотном. Размеры и растр проверены. Разбиение на кабинеты неизвестно.')
    }else{
    o=make('surface',name,{width:r.scale[0],height:r.scale[1],pos:r.position.slice(),rot:[0,0,0],scale:1,pxW:r.resolution[0],pxH:r.resolution[1]});
    row('Stage','PARTIAL',name,'Штатный прямоугольник Designer. Проверены 4 угла и UV. Исходная диагональ триангуляции недоступна.')
    }
   }else if(['led','surface'].includes(r.kind)&&validModel(r)){
    const pos=r.mesh.vertices[0].world.slice(),vertices=r.mesh.vertices.map(v=>v.world.map((n,i)=>n-pos[i]));
    if(vertices.some(v=>!technicalVector080(v,3))){row('Stage','PARTIAL',name,'Геометрия вне диапазона редактора');continue}
    o=make('model',name,{pos,rot:[0,0,0],scale:1,vertices,uvs:r.mesh.vertices.map(v=>r.mesh.topology==='VERIFIED_OBJ'?[v.uv[0],1-v.uv[1]]:v.uv),faces:r.mesh.faces.map(f=>f.map(i=>[i,i])),hasUV:true,mapped:true,pxW:r.resolution[0],pxH:r.resolution[1],exportRole0517:r.kind});
    row('Stage','IMPORTED',name,'Мировые вершины и UV; исходная иерархия сохранена отдельно')
   }else if(r.kind==='projector'&&technicalVector080(r.position,3)&&technicalVector080(r.aim,3)&&Math.hypot(...r.aim.map((v,i)=>v-r.position[i]))>1e-6&&technicalVector080(r.rotation,3)&&Math.abs(r.rotation[2])<=360&&technicalVector080(r.shift,2,1.5)&&Number.isFinite(r.throw)&&r.throw>=.1&&r.throw<=20){
    o=make('projector',name,{pos:r.position.slice(),aim:r.aim.slice(),rot:r.rotation.slice(),roll:r.rotation[2],throw:r.throw,shiftX:r.shift[0]*100,shiftY:r.shift[1]*100,pxW:r.resolution[0],pxH:r.resolution[1],targetIds058:[]});
    row('Stage','PARTIAL',name,'Положение и оптика; QuickCal, warp и Blend не восстанавливались')
   }else{row('Stage','UNSUPPORTED',name,'Недоступны проверенные грани, UV, мировые координаты или параметры проектора; без фиктивной плоскости');continue}
   p.objects.push(o);links.set(r.uid,{id:o.id,path:r.path,kind:r.kind})
  }
  for(const r of stage){const link=links.get(r.uid);if(!link||r.kind!=='projector')continue;const o=p.objects.find(x=>x.id===link.id),target=(r.screens||[]).map(t=>links.get(t.uid)).filter((t,i)=>t&&t.path===r.screens[i].path);o.targetIds058=[...new Set(target.map(t=>t.id))];if(target.length!==(r.screens||[]).length||!r.screens?.length)row('Stage','PARTIAL',r.name,'Часть целей не восстановлена')}
  const planes=p.objects.filter(o=>o.type==='surface');
  if(planes.length===1&&p.objects.some(o=>o.type==='projector'&&o.targetIds058.includes(planes[0].id)))p.target=planes[0].id;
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
  if(p?.technicalImport080&&!['probe','version','technicalRead080','feedInventory0534','iceAudit0528','iceCapabilities0531','projectorAudit051','topology050','inventory050'].includes(q.op))throw Error('Импортированный технический проект: запись в Designer заблокирована до отдельной приёмки обратного Build/Sync.');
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
  const home=home300?.querySelector('.homeActions300');
  if(home){
   const imp=document.createElement('button');imp.type='button';imp.textContent='Импорт из Designer';
   imp.onclick=()=>{home300.close();openTechnicalSnapshot070()};
   const details=document.createElement('button');details.type='button';details.textContent='Данные импорта';
   details.onclick=()=>{if(project.technicalImport080){home300.close();importedReport080(project)}};
   const refresh=()=>{
    details.disabled=!project.technicalImport080;
    details.title=details.disabled?'Открой проект, импортированный из Designer':'Отчёт по текущему импортированному проекту';
   };
   const showHome=openHome300;
   openHome300=async function(...args){await showHome.apply(this,args);refresh()};
   home.append(imp,details);refresh()
  }
 }
 try{installReverse080()}catch(e){console.error('Reverse import initialization',e)}
 // D3PB_REVERSE_IMPORT_080_END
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
  const style=document.createElement('style');style.textContent='.pngDrop080{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}.pngDrop080 button{max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:grab}.pngDrop080 .hint{color:var(--muted)}.tlgrid.drop080{outline:2px solid var(--accent)}';document.head.append(style);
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
 }
 try{installWorkspaceControls080()}catch(e){console.error('Workspace controls initialization',e)}
 // D3PB_WORKSPACE_CONTROLS_080_END
 const loadWithVirtualNames080=loadProject;
 loadProject=function(raw){
  const p=loadWithVirtualNames080(raw),names=JSON.parse(raw).virtualServerNames080;
  if(Array.isArray(names)&&names.length<=16&&names.every(v=>typeof v==='string'&&v.length<=100&&!/[\x00-\x1f]/.test(v)))p.virtualServerNames080=names.slice();
  return p
 };
 // D3PB_PRODUCTION_SYNC_080_BEGIN
 const sameSmart080=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const smartName080=n=>String(n||'').trim().toLowerCase();
 const smartNear080=(a,b,t=.0001)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>Number.isFinite(x)&&Number.isFinite(b[i])&&Math.abs(x-b[i])<=t);
 function smartState080(p){
  const q=p.smartSync080;if(!q)return null;
  if(q.schema!==1||!Array.isArray(q.identity)||q.identity.length!==3||!q.identity.every(x=>typeof x==='string'&&x.length>0&&x.length<=2048)||!Array.isArray(q.links)||q.links.length>1500)throw Error('Повреждены Smart Sync bindings');
  const ids=new Set(),uids=new Set();
  for(const l of q.links){if(!l||!['id','uid','path','kind','name'].every(k=>typeof l[k]==='string'&&l[k].length>0&&l[k].length<=2048)||!['led','surface','projector'].includes(l.kind)||ids.has(l.id)||uids.has(l.uid))throw Error('Неоднозначные Smart Sync bindings');ids.add(l.id);uids.add(l.uid)}
  return q
 }
 function localProtected080(p,o){
  const a=p.ice0528,u=p.universalCal090;if(u?.locks?.length&&(u.target===o.id||u.locks.includes(o.id)))return true;return !!(a?.locked&&(a.surfaceId===o.id||a.result?.stats?.some(s=>s.id===o.id)))
 }
 function remoteProtected080(r,stage){
  return r.kind==='projector'?r.calibrationProtected!==false:stage.some(x=>x.kind==='projector'&&x.calibrationProtected!==false&&(!Array.isArray(x.screens)||x.screens.some(s=>s.uid===r.uid||s.path===r.path)))
 }
 function poseMatches080(o,r){
  const dir=(p,a)=>{if(!Array.isArray(p)||!Array.isArray(a)||p.length!==3||a.length!==3)return null;const d=a.map((x,i)=>x-p[i]),n=Math.hypot(...d);return n>1e-6&&Number.isFinite(n)?d.map(x=>x/n):null};
  return smartNear080(o.pos,r.position)&&smartNear080(dir(o.pos,o.aim),dir(r.position,r.aim))&&smartNear080([(o.shiftX||0)/100,(o.shiftY||0)/100],r.shift)&&Number.isFinite(r.throw)&&Math.abs(o.throw-r.throw)<.0001&&Number.isFinite(r.rotation?.[2])&&Math.abs((((r.rotation[2]-(o.roll||0))%360)+540)%360-180)<.001
 }
 function smartDiff080(p,s){
  if(!Array.isArray(s?.stage)||!Array.isArray(s.identity))throw Error('Нет подтверждённого Stage');
  const b=smartState080(p),identityOk=!b||sameSmart080(b.identity,s.identity);
  return p.objects.filter(o=>o.visible!==false).map(o=>{
   const kind=stageKind0517(o),l=b?.links.find(x=>x.id===o.id),names=s.stage.filter(x=>smartName080(x.name)===smartName080(o.name)),byuid=l?s.stage.filter(r=>r.uid===l.uid):[],r=l?byuid[0]:names[0];
   const row=(state,note)=>({id:o.id,name:o.name,kind,state,note,uid:r?.uid||null,path:r?.path||null,canBind:identityOk&&!l&&names.length===1&&r?.uid&&r?.path&&r.kind===kind&&!b?.links.some(x=>x.uid===r.uid)});
   if(!kind)return row('UNSUPPORTED','Локальный объект не экспортируется');
   if(!identityOk)return row('CONFLICT','Другой Designer / Stage');
   if(l&&(byuid.length!==1||r.path!==l.path||r.kind!==kind||l.kind!==kind||smartName080(r.name)!==smartName080(o.name)||names.length!==1||names[0].uid!==r.uid))return row('CONFLICT','UID/path/type/name изменились; требуется ручная сверка');
   if(!l&&names.length===0)return row(localProtected080(p,o)?'PROTECTED':'CREATE','Нет совпадения имени; создание только явным Build');
   if(!l&&(names.length!==1||!r.uid||!r.path||r.kind!==kind))return row('CONFLICT','Неоднозначное имя / тип / UID');
   if(!l)return row(localProtected080(p,o)||remoteProtected080(r,s.stage)?'PROTECTED':'VERIFY','Имя не доказывает identity; сверь UID/path и подтверди привязку вручную');
   if(localProtected080(p,o)||remoteProtected080(r,s.stage))return row('PROTECTED','Calibration Lock / QuickCal / неизвестная защита');
   if(!smartNear080(resolution(o),r.resolution))return row('CONFLICT','Растр отличается; не изменяется автоматически');
   if(kind==='projector'){
    const targets=pjTargets058(o),linked=targets.map(t=>b.links.find(x=>x.id===t.id));
    if(!Array.isArray(r.screens)||linked.some(x=>!x)||!sameSmart080(linked.map(x=>x.uid).sort(),r.screens.map(x=>x.uid).sort()))return row('VERIFY','Цели не подтверждены по UID; не изменять оптику');
    return row(poseMatches080(o,r)?'UNCHANGED':'UPDATE','UID, растр, цели; сравнение pose/optics, не физическая проверка')
   }
   return row('VERIFY','UID связан; геометрия/UV/иерархия требуют отдельной сверки. Не считать Unchanged');
  })
 }
 function confirmSmartLink080(p,s,id,uid){
  const q=smartDiff080(p,s).find(x=>x.id===id);
  if(!q?.canBind||q.uid!==uid)throw Error('Привязка неоднозначна или изменилась');
  const r=s.stage.find(x=>x.uid===uid),b=smartState080(p)||{schema:1,identity:s.identity.slice(),links:[]};
  const next={...b,links:[...b.links,{id,uid:r.uid,path:r.path,kind:r.kind,name:r.name}]};smartState080({smartSync080:next});return next
 }
 function assertSmartBindings080(p,probe,requireMatches=false){
  const b=smartState080(p);if(!b)return;
  if(!sameSmart080(b.identity,probe.identity))throw Error('Smart Sync: другой проект / Stage');
  for(const l of b.links){
   const o=p.objects.find(o=>o.id===l.id),r=probe.stage.filter(r=>r.uid===l.uid);
   if(!o||stageKind0517(o)!==l.kind||r.length!==1||!smartNear080(resolution(o),r[0].resolution)||r[0].path!==l.path||r[0].kind!==l.kind||smartName080(r[0].name)!==smartName080(o.name)||probe.stage.filter(x=>smartName080(x.name)===smartName080(o.name)).length!==1)throw Error('Smart Sync: привязка изменилась '+l.name)
  }
  if(requireMatches)for(const o of p.objects.filter(x=>x.visible!==false&&stageKind0517(x))){
   if(probe.stage.some(r=>smartName080(r.name)===smartName080(o.name))&&!b.links.some(l=>l.id===o.id))throw Error('Smart Sync: подтвердить UID существующего '+o.name+' перед Build / Sync')
  }
 }
 function productionReport080(p,pack,timelines,live=null){
  const base=localProduction070(p,pack),rows=base.rows.filter(r=>r.area!=='Designer');
  const add=(area,status,message,source='local')=>rows.push({area,status,message,source});
  const objs=new Map(p.objects.map(o=>[o.id,o])),assets=new Set((p.media||[]).map(x=>x.id)),tlNames=new Set();
  for(const t of timelines||[]){
   const n=smartName080(t.name);if(!n||tlNames.has(n))add('Timeline','BLOCK','Повтор имени '+t.name);tlNames.add(n);
   for(const c of t.clips||[]){
    if(!assets.has(c.assetId))add('Timeline','BLOCK','PNG отсутствует: '+t.name+' / '+c.assetId);
    if(!Array.isArray(c.targets)||!c.targets.length||c.targets.some(id=>!objs.has(id)))add('Timeline','BLOCK','Цель отсутствует: '+t.name+' / '+c.name);
    if(!Number.isFinite(c.start)||!Number.isFinite(c.duration)||c.start<0||c.duration<=0||c.start+c.duration>86400)add('Timeline','BLOCK','Границы клипа: '+t.name)
   }
  }
  for(const o of p.objects){if(o.mediaId&&!assets.has(o.mediaId))add('Mapping','BLOCK','Отсутствует PNG для '+o.name);if(o.opacityMask022?.id&&!assets.has(o.opacityMask022.id))add('Mapping','BLOCK','Отсутствует маска для '+o.name)}
  const a=p.ice0528;
  if(a?.result){
   const r=iceError0528(a);add('Coverage',Number.isFinite(a.result.coverage)&&a.result.coverage<.999?'WARN':'INFO','Расчётное покрытие: '+(Number.isFinite(a.result.coverage)?(a.result.coverage*100).toFixed(1)+'%':'неизвестно')+'; не физический тест');
   add('C / стыки',r.failed?'BLOCK':r.passed!==r.seams.length||!r.seams.length?'UNKNOWN':'INFO',r.passed+'/'+r.seams.length+' измеренных стыков в допуске '+r.toleranceMm+' мм; введено оператором');
  }
  if(!live?.snapshot)add('Designer','UNKNOWN',live?.error||'Live read не выполнялся','readback');
  else{
   const s=live.snapshot;add('Designer',s.status==='OK'?'INFO':'WARN','Технический снимок '+s.status+' · '+s.identity.join(' / '),'readback');
   for(const e of s.errors)add('API','UNKNOWN',e.where+' · '+e.message,'readback');
   for(const r of smartDiff080(p,s))add('Stage',r.state==='CONFLICT'?'BLOCK':['CREATE','UPDATE','VERIFY','UNSUPPORTED'].includes(r.state)?'WARN':'INFO',r.name+' · '+r.state+' · '+r.note,'readback');
   for(const m of s.mappings){if(!m.uid||!m.path||!Array.isArray(m.screens)||!m.screens.length||m.screens.some(t=>!s.stage.some(r=>r.uid===t.uid&&r.path===t.path)))add('Mapping','WARN','Не подтверждены связи: '+m.name,'readback');else add('Mapping','INFO',m.name+' · '+m.kind+' · '+m.screens.length+' targets; параметры/маски требуют сверки','readback')}
   const feeds=new Set(),pjRects=new Map();
   for(const machine of s.machines){
    const f=machine.feed;if(!f?.uid||feeds.has(f.uid)){add('Feeds','WARN','Отсутствует или общий Feed Scene: '+machine.name,'readback');continue}feeds.add(f.uid);
    const heads=f.heads||[],rects=f.rects||[],seen=new Set();
    for(const h of heads){if(!Number.isInteger(h.head)||seen.has(h.head)||!technicalRaster080(h.resolution))add('Feeds','BLOCK','Некорректный/повторный head: '+machine.name+' · '+h.head,'readback');seen.add(h.head)}
    for(const r of rects){
     const n=machine.name+' · Head '+r.head,h=heads.find(h=>h.head===r.head),src=s.stage.find(x=>x.uid===r.sourceUid&&x.path===r.sourcePath);
     if(r.head===0||/gui|desktop|operator|control monitor|internal display|built-in|laptop|управлен|встроенн/i.test(h?.name||'')){add('Feeds','INFO',n+' — GUI; не изменять','readback');continue}
     if(!h||!technicalRaster080(h.resolution)||!technicalVector080(r.rect,4,1e6)||r.rect[0]<0||r.rect[1]<0||r.rect[2]<=0||r.rect[3]<=0||r.rect[0]+r.rect[2]>h.resolution[0]+.001||r.rect[1]+r.rect[3]>h.resolution[1]+.001){add('Feeds','BLOCK',n+' · rect вне растра / head не подтверждён','readback');continue}
     if(!src||!['led','projector'].includes(src.kind))add('Feeds','WARN',n+' · необычный источник: '+r.sourcePath,'readback');
     if(src?.kind==='projector'){
      const [x,y,w,z]=r.rect;pjRects.set(src.uid,(pjRects.get(src.uid)||0)+1);
      if(x||y||!smartNear080([w,z],h.resolution)||!smartNear080(h.resolution,src.resolution)||r.rotation!==0)add('Feeds','BLOCK',n+' · PJ не заполняет нативный растр','readback')
     }
    }
    if(rects.length>2000)add('Feeds','UNKNOWN',machine.name+' · слишком много FeedRect для проверки пересечений','readback');
    else for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
     const a=rects[i],b=rects[j];if(a.head<=0||a.head!==b.head||/gui|desktop|operator|control monitor|internal display|built-in|laptop|управлен|встроенн/i.test(heads.find(h=>h.head===a.head)?.name||'')||!technicalVector080(a.rect,4,1e6)||!technicalVector080(b.rect,4,1e6))continue;
     const [x,y,w,h]=a.rect,[X,Y,W,H]=b.rect;if(Math.min(x+w,X+W)>Math.max(x,X)&&Math.min(y+h,Y+H)>Math.max(y,Y))add('Feeds','BLOCK',machine.name+' · Head '+a.head+' · пересечение FeedRect','readback')
    }
   }
   for(const r of s.stage.filter(r=>r.kind==='projector'))if(pjRects.get(r.uid)!==1)add('Feeds','WARN',r.name+' · назначений физического head: '+(pjRects.get(r.uid)||0),'readback');
   if(!live.tracks)add('Timeline','UNKNOWN','Track inventory не прочитан','readback');else{for(const t of timelines||[]){const matches=live.tracks.filter(x=>smartName080(x.name)===smartName080(t.name));add('Timeline',matches.length===1?'INFO':'WARN',t.name+' · Track matches '+matches.length+'; слои/медиа не сверены','readback')}}
   if(!live.audit)add('QuickCal','UNKNOWN','QuickCal API не прочитан','readback');else{
    for(const r of s.stage.filter(r=>r.kind==='projector')){
     const q=live.audit.projectors?.filter(x=>x.uid===r.uid&&x.path===r.path);if(q?.length!==1||q[0].error){add('QuickCal','UNKNOWN',r.name+' · данные недоступны','readback');continue}
     const x=q[0],ready=x.auto&&Number.isFinite(x.lineups)&&Number.isFinite(x.required)&&x.lineups>=x.required;
     add('QuickCal',ready?'INFO':'WARN',r.name+' · '+x.lineups+'/'+x.required+' lineups · '+x.method+' · Blend '+x.blend+' / snapshot '+x.snapshot,'readback')
     const stat=a?.result?.stats?.find(t=>smartName080(t.name)===smartName080(r.name)),surface=p.objects.find(o=>o.id===a?.surfaceId);
     if(stat&&surface){
      const planned=a.result.points.filter(t=>t.projectors.includes(stat.name)),boundSurface=smartState080(p)?.links.find(l=>l.id===surface.id),nativeSurface=boundSurface&&s.stage.find(t=>t.uid===boundSurface.uid&&t.path===boundSurface.path);
      if(!nativeSurface)add('P / lineups','UNKNOWN',r.name+' · нет подтверждённого UID поверхности','readback');
      else{
       let count=0;for(const t of planned){const name=(iceName0528(surface.name)+'_'+t.id).toLowerCase(),refs=(live.audit.references||[]).filter(z=>z.name===name&&z.parent===nativeSurface.uid&&smartNear080(z.world,t.world,.001));if(refs.length===1&&x.points?.some(z=>z.uid===refs[0].uid&&z.poses===1&&technicalVector080(z.pixel,2,1e6)))count++}
       add('P / lineups',count===planned.length&&planned.length?'INFO':'WARN',r.name+' · подтверждены '+count+'/'+planned.length+' P по UID, parent, world и single pose','readback')
      }
     }
    }
   }
  }
  add('Стенд','UNKNOWN','Сигнал, EDID, коммутация, test PNG, яркость, реальные C и серое/белое поле требуют подтверждения оператором','physical');
  return {...base,schema:2,scope:'production-read-only',candidate:'0.8.0',identity:live?.snapshot?.identity||null,rows,blocked:rows.filter(r=>r.status==='BLOCK').length,warnings:rows.filter(r=>r.status==='WARN').length,unknown:rows.filter(r=>r.status==='UNKNOWN').length}
 }
 async function productionLive080(send,p){
  const snapshot=await readTechnical080(send,p),identity=snapshot.identity;
  const tryRead=async op=>{let r;try{r=await send({op,identity})}catch{return null}if(r?.identity&&!sameSmart080(r.identity,identity))throw Error('Designer / Stage изменился');return r?.status==='OK'&&sameSmart080(r.identity,identity)?r:null};
  const t=await tryRead('inventory050'),audit=await tryRead('iceAudit0528'),last=await send({op:'probe'});
  if(last.status!=='OK'||!sameSmart080(last.identity,identity))throw Error('Designer / Stage изменился');
  return {snapshot,tracks:Array.isArray(t?.tracks)?t.tracks:null,audit}
 }
 function openProductionSync080(smart=false){
  let ep={host:'',port:80};try{Object.assign(ep,JSON.parse(localStorage.getItem('d3pb-endpoint')||'{}'))}catch{}
  const owner=project,local=()=>productionReport080(owner,packFeeds(),showData().timelines);
  modal(smart?'Smart Sync · связи и сравнение':'Production Check · 0.8.0','<p>Только чтение Designer. '+(smart?'UID/path подтверждаются оператором; существующие связи не заменяются автоматически. Для записи — отдельный Build / Sync.':'Расчёт, live readback и физическая проверка разделены.')+'</p><div class="formgrid"><div><label>IPv4</label><input id="psHost080" value="'+safe(ep.host)+'"></div><div><label>Port</label><input id="psPort080" type="number" value="'+safe(ep.port)+'"></div></div><div class="row"><button id="psRead080">Прочитать Designer</button><button id="psExport080" disabled>Отчёт JSON</button>'+(smart?'<button id="psBind080" disabled>Подтвердить UID выбранного объекта</button><button id="psReset080">Сбросить связи локально</button>':'')+'</div><select id="psPick080" '+(smart?'':'hidden')+'></select><pre id="psReport080" style="white-space:pre-wrap;max-height:50vh;overflow:auto"></pre>',null,'Закрыть');
  const report=$('#psReport080'),pick=$('#psPick080'),read=$('#psRead080'),save=$('#psExport080');let result=null,snapshot=null,rev=revision;
  function show(r){result=r;report.textContent=smart?r.diff.map(x=>x.state+' · '+x.name+' · '+x.note+'\n  '+(x.uid||'—')+' · '+(x.path||'—')).join('\n'):r.rows.map(x=>x.status+' · '+x.area+' · '+x.message).join('\n');save.disabled=false}
  if(!smart)show(local());
  read.onclick=async()=>{read.disabled=true;save.disabled=true;if(smart)$('#psBind080').disabled=true;result=null;snapshot=null;rev=revision;
   try{const e={host:$('#psHost080').value.trim(),port:Number($('#psPort080').value)};if(!e.host||!Number.isInteger(e.port)||e.port<1||e.port>65535)throw Error('Проверь IPv4 / port');
    const send=q=>iceSend0528(e,q),live=await productionLive080(send,owner);
    if(owner!==project||rev!==revision||!report.isConnected)throw Error('Локальный проект или окно изменились; повтори чтение');snapshot=live.snapshot;
    if(smart){const diff=smartDiff080(owner,snapshot);show({schema:1,scope:'smart-sync-preview-read-only',identity:snapshot.identity,diff,mappings:snapshot.mappings.map(m=>({uid:m.uid,path:m.path,name:m.name,kind:m.kind})),tracks:live.tracks,machines:snapshot.machines.map(m=>({uid:m.uid,path:m.path,name:m.name,feedUid:m.feed?.uid})),note:'Mapping, PNG, Timeline, Feeds and surface geometry require separate comparison; no write'});pick.replaceChildren(...diff.filter(x=>x.canBind).map(x=>new Option(x.name+' · '+x.path,x.id)));$('#psBind080').disabled=!pick.options.length}
    else show(productionReport080(owner,packFeeds(),showData().timelines,live))
   }catch(e){if(!smart&&owner===project&&report.isConnected)show(productionReport080(owner,packFeeds(),showData().timelines,{error:e.message}));else report.textContent=e.message}finally{read.disabled=false}
  };
  save.onclick=()=>{if(result)originalDownload(smart?'smart_sync_preview.json':'production_check_080.json',JSON.stringify(result,null,2),'application/json')};
  if(smart){
   $('#psBind080').onclick=()=>{try{if(owner!==project||rev!==revision||!snapshot)throw Error('Повтори чтение');const r=smartDiff080(owner,snapshot).find(x=>x.id===pick.value);if(!r?.canBind||!confirm('Сверь в Designer вручную: '+r.name+'\nUID '+r.uid+'\n'+r.path+'\nПодтвердить связь локально? Это не проверка геометрии.'))return;const next=confirmSmartLink080(owner,snapshot,r.id,r.uid);change(()=>owner.smartSync080=next);read.click()}catch(e){report.textContent=e.message}};
   $('#psReset080').onclick=()=>{if(owner===project&&confirm('Удалить все сохранённые UID связи локально? Designer не изменится.')){change(()=>delete owner.smartSync080);read.click()}}
  }
 }
 function installProductionSync080(){
  const prev=loadProject;loadProject=function(raw){const p=prev(raw),s=JSON.parse(raw);if(s.smartSync080)p.smartSync080=clone(smartState080(s));return p};
  workspaceUI080.openSmartSync=()=>openProductionSync080(true);
 }
 try{installProductionSync080()}catch(e){console.error('Production / Sync initialization',e)}
 // D3PB_PRODUCTION_SYNC_080_END


 // D3PB_RASTER_080_BEGIN
// Per-port rasters: local planning only.
function feedSize090(t){return t.rotation%2?[t.h,t.w]:[t.w,t.h]}
function feedRasterFor080(cfg,overrides,index,t=null){return overrides[index]||(t?.dedicated?(t.rotation%2?[t.fullH,t.fullW]:[t.fullW,t.fullH]):[cfg.width,cfg.height])}
function feedPlacement080(cfg,objects,overrides,t,all){
 if(t.out===null)return '';
 if(!Number.isSafeInteger(t.out)||t.out<0||t.out>=cfg.count*cfg.outputs)return 'Выход больше не существует';
 const o=objects.get(t.id);if(!isFeedSource(o))return 'Не физический источник';
 if(![t.sx,t.sy,t.w,t.h,t.x,t.y,t.fullW,t.fullH].every(Number.isSafeInteger)||t.sx<0||t.sy<0||t.w<=0||t.h<=0||t.sx+t.w>t.fullW||t.sy+t.h>t.fullH)return 'Некорректный прямоугольник';
 const dedicated=o.type==='projector'&&!cfg.split,[W,H]=feedRasterFor080(cfg,overrides,t.out,{...t,dedicated});
 const [dw,dh]=feedSize090(t);
 if(t.x<0||t.y<0||t.x+dw>W||t.y+dh>H)return 'За границей растра '+W+'×'+H;
 if(o.type==='projector'&&(t.sx||t.sy||t.w!==t.fullW||t.h!==t.fullH))return 'Проектор должен идти целиком';
 if(dedicated&&(t.x||t.y||dw!==W||dh!==H||!overrides[t.out]&&(dw>cfg.width||dh>cfg.height)))return 'Требуется отдельный native raster';
 const others=all.filter(a=>a.key!==t.key&&a.out===t.out);
 if(!cfg.split&&(dedicated&&others.length||others.some(a=>objects.get(a.id)?.type==='projector')))return 'Для общего выхода с проектором нужен внешний разделитель';
 if(others.some(a=>{const [w,h]=feedSize090(a);return t.x<a.x+w&&t.x+dw>a.x&&t.y<a.y+h&&t.y+dh>a.y}))return 'Пересечение прямоугольников';
 return ''
}
function autoPackFeeds080(cfg,objects,overrides,resolve){
 const outs=Array.from({length:cfg.count*cfg.outputs},(_,i)=>{const [w,h]=feedRasterFor080(cfg,overrides,i);return {i,items:[],free:[{x:0,y:0,w,h}]}});
 const unplaced=[],warnings=[],sources=objects.filter(isFeedSource).slice().sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true,sensitivity:'base'}));
 const item=(o,w,h,sx=0,sy=0)=>({id:o.id,name:o.name,color:o.color,w,h,sx,sy,dedicated:o.type==='projector'&&!cfg.split});
 const take=(out,r,t,reserve=false)=>{out.items.push({...t,x:r.x,y:r.y});out.free=out.free.filter(a=>a!==r);if(!reserve){if(r.w>t.w)out.free.push({x:r.x+t.w,y:r.y,w:r.w-t.w,h:t.h});if(r.h>t.h)out.free.push({x:r.x,y:r.y+t.h,w:r.w,h:r.h-t.h})}};
 const pjs=sources.filter(o=>o.type==='projector'),assigned=new Set();
 if(!cfg.split)for(const o of pjs){const [w,h]=resolve(o),out=outs.find(v=>!v.items.length&&overrides[v.i]?.[0]===w&&overrides[v.i][1]===h);if(out){take(out,out.free[0],item(o,w,h),true);assigned.add(o.id)}}
 for(const o of pjs){
  if(assigned.has(o.id))continue;const [w,h]=resolve(o);let best=null;
  for(const out of outs){if(!cfg.split&&(out.items.length||overrides[out.i]))continue;for(const r of out.free)if(w<=r.w&&h<=r.h){const score=r.w*r.h-w*h+(out.items.length?0:1e12);if(!best||score<best.score)best={out,r,score}}}
  if(best)take(best.out,best.r,item(o,w,h),!cfg.split);else unplaced.push({...item(o,w,h),reason:'Нет подходящего выхода'})
 }
 for(const o of sources.filter(x=>x.type!=='projector').sort((a,b)=>{const x=resolve(a),y=resolve(b);return y[0]*y[1]-x[0]*x[1]})){
  const [W,H]=resolve(o),queue=[{sx:0,sy:0,w:W,h:H}];let pieces=0;
  const cabinet=['led','ring','curve'].includes(o.type),cw=cabinet?o.pxW:1,ch=cabinet?o.pxH:1;
  const fit=(remaining,space,step)=>remaining<=space?remaining:Math.floor(space/Math.max(1,step))*Math.max(1,step);
  while(queue.length){const q=queue.shift();if(++pieces>4096){for(const z of [q,...queue])unplaced.push({...item(o,z.w,z.h,z.sx,z.sy),reason:'Лимит фрагментов'});break}
   let best=null;for(const out of outs)for(const r of out.free){const w=fit(q.w,r.w,cw),h=fit(q.h,r.h,ch);if(w<=0||h<=0)continue;const area=w*h;if(!best||area>best.area||area===best.area&&out.items.length>0&&best.out.items.length===0)best={out,r,w,h,area}}
   if(!best){unplaced.push({...item(o,q.w,q.h,q.sx,q.sy),reason:'Не хватает места / выходов'});continue}
   const {w,h,out,r}=best;take(out,r,item(o,w,h,q.sx,q.sy));if(q.w>w)queue.push({sx:q.sx+w,sy:q.sy,w:q.w-w,h});if(q.h>h)queue.push({sx:q.sx,sy:q.sy+h,w:q.w,h:q.h-h});
  }
 }
 return {outs,unplaced,warnings}
}

function rasterText080(p=project){
 if(typeof p.feedRaster080==='string')return p.feedRaster080;
 try{return String(JSON.parse(localStorage.getItem('d3pb-build058:'+projectID300(p))||'{}').headSizes058||'')}catch{return ''}
}
function rasterState080(){try{return {overrides:feedRasters0534(project.server,rasterText080()),error:''}}catch(e){return {overrides:{},error:e.message}}}
function installRaster080(){
 const load=loadProject;loadProject=function(raw){const p=load(raw),src=JSON.parse(raw);if(typeof src.feedRaster080==='string'&&src.feedRaster080.length<=50000)p.feedRaster080=src.feedRaster080;return p};
 const oldLayout=validateStoredLayout;
 validateStoredLayout=function(arr,p){
  const rotations=new Map(arr.filter(t=>Number.isInteger(t?.rotation)&&t.rotation>=0&&t.rotation<=3).map(t=>[t.key,t.rotation]));
  return oldLayout(arr,p).map(t=>rotations.has(t.key)?{...t,rotation:rotations.get(t.key)}:t)
 };
 const oldSplit=splitTile;
 splitTile=function(t,axis,at){if(t.rotation&&t.out!==null){say('Сними повёрнутый фрагмент с выхода перед нарезкой.','warn');return}return oldSplit(t,axis,at)};
 const oldSvg=feedSvg;
 feedSvg=function(t,o,source){
  const svg=oldSvg(t,o,source),r=t.rotation||0;
  if(source||!r)return svg;
  const [dx,dy]=[[0,0],[t.h,0],[t.w,t.h],[0,t.w]][r];
  return svg.replace('<g class="tile"','<g transform="translate('+(t.x+dx)+' '+(t.y+dy)+') rotate('+(90*r)+') translate('+(-t.x)+' '+(-t.y)+')" class="tile"')
 };
 const oldAuto=autoPackFeeds,oldSource=sourceTiles,oldRender=renderFeed;
 let active=null,cacheOwner=null,cacheRaster='';const settings=()=>active||rasterState080();
 autoPackFeeds=function(){const state=settings();return Object.keys(state.overrides).length?autoPackFeeds080(project.server,project.objects,state.overrides,resolution):oldAuto()};
 sourceTiles=function(){const key=JSON.stringify(settings());if(cacheOwner!==project||cacheRaster!==key){feedResult=null;cacheOwner=project;cacheRaster=key}return oldSource()};
 placementIssue=function(t,all){const state=settings();if(t.out!==null&&state.error)return 'Растры: '+state.error;return feedPlacement080(project.server,new Map(project.objects.map(o=>[o.id,o])),state.overrides,t,all)};
 packFeeds=function(explicit){
  const before=active;active=explicit===undefined?rasterState080():{overrides:explicit,error:''};
  try{const cfg=project.server,tiles=sourceTiles(),outs=Array.from({length:cfg.count*cfg.outputs},(_,i)=>({i,items:[],raster:feedRasterFor080(cfg,active.overrides,i)})),unplaced=[],warnings=[],byId=new Map(project.objects.map(o=>[o.id,o]));
   if(active.error)warnings.push('Растры: '+active.error);
   for(const t of tiles){const o=byId.get(t.id);if(!isFeedSource(o))continue;const item={...t,name:o.name,color:o.color,dedicated:o.type==='projector'&&!cfg.split},err=placementIssue(t,tiles);
    if(t.out===null||err){unplaced.push({...item,reason:err||'Не назначен выход'});if(err)warnings.push(o.name+': '+err)}
    else{outs[t.out].items.push(item);if(item.dedicated){outs[t.out].raster=feedRasterFor080(cfg,active.overrides,t.out,item);if(!active.overrides[t.out])warnings.push(o.name+': native raster предложен; проверь реальный выход')}}
   }return {outs,unplaced,warnings:[...new Set(warnings)],tiles,rasterError:active.error}
  }finally{active=before}
 };
 feedSetPosition=function(t,out,x,y){const cfg=project.server,o=project.objects.find(o=>o.id===t.id),state=settings();
  if(out!==null){const [W,H]=feedRasterFor080(cfg,state.overrides,out,{...t,dedicated:o?.type==='projector'&&!cfg.split});x=Math.round(x);y=Math.round(y);const [w,h]=feedSize090(t);if(w<=W)x=clamp(x,0,W-w);if(h<=H)y=clamp(y,0,H-h)}else{x=0;y=0}
  const next={...t,out,x,y},err=placementIssue(next,sourceTiles());if(err){say(err+' — раскладка не изменена.','warn');return false}editLayout(a=>{const i=a.findIndex(v=>v.key===t.key);if(i<0)throw Error('Фрагмент устарел');a[i]=next;feedSelected=t.key},out===null?'Фрагмент снят с выхода.':'Feed Rectangle перемещён.');return true
 };
 feedDropPosition=function(d,svg,e){const p=feedPoint(svg,e),vb=svg.viewBox.baseVal,others=sourceTiles().filter(t=>t.key!==d.t.key&&t.out===Number(svg.dataset.output));const [w,h]=feedSize090(d.t);return snapRect(p[0]-d.offset[0],p[1]-d.offset[1],w,h,vb.width,vb.height,others.map(t=>{const [w,h]=feedSize090(t);return {...t,w,h}}),svg,e.altKey)};
 let outputZoom=100;
 renderFeed=function(){
  oldRender.apply(this,arguments);
  const grid=$('#feed .outgrid');
  if(!grid)return;
  const pack=packFeeds(),cards=[],tile=pack.tiles.find(t=>t.key===feedSelected),tools=$('#feed .feededit .row');
  if(tile&&tools){
   const label=document.createElement('label'),select=document.createElement('select');
   label.textContent='Поворот ';label.append(select);tools.append(label);
   [0,90,180,270].forEach((value,i)=>select.add(new Option(value+'°',i,false,i===(tile.rotation||0))));
   select.onchange=()=>{
    const rotation=Number(select.value),issue=placementIssue({...tile,rotation},pack.tiles);
    if(issue){select.value=tile.rotation||0;say(issue,'warn');return}
    editLayout(a=>{a.find(t=>t.key===tile.key).rotation=rotation},'Поворот FeedRect сохранён.')
   }
  }
  for(const svg of grid.querySelectorAll('svg[data-output]')){
   const out=pack.outs[Number(svg.dataset.output)];
   if(!out)continue;
   const [w,h]=out.raster,bg=svg.firstElementChild,card=svg.parentElement;
   svg.setAttribute('viewBox','0 0 '+w+' '+h);
   Object.assign(svg.style,{aspectRatio:w+'/'+h,width:'100%',height:'auto',maxHeight:'none'});
   if(bg?.tagName.toLowerCase()==='rect'){bg.setAttribute('width',w);bg.setAttribute('height',h)}
   const label=card.querySelector('.outlabel span');
   if(label)label.textContent=w+'×'+h+' · '+(100*out.items.reduce((n,t)=>n+t.w*t.h,0)/(w*h)).toFixed(1)+'%';
   cards.push({card,w,h})
  }
  const label=document.createElement('label'),slider=document.createElement('input'),value=document.createElement('button');
  label.textContent='Масштаб ';
  slider.type='range';slider.min='50';slider.max='175';slider.step='5';slider.value=outputZoom;
  slider.setAttribute('aria-label','Масштаб карты выходов');label.append(slider);
  value.type='button';value.title='Сбросить масштаб';
  const fit=()=>{
   value.textContent=outputZoom+' %';
   for(const {card,w,h} of cards){
    const width=Math.min(300,200*w/h)*outputZoom/100;
    Object.assign(card.style,{width:width+'px',maxWidth:'100%',boxSizing:'border-box',minWidth:'0'})
   }
   refreshFeedMedia()
  };
  Object.assign(grid.style,{display:'flex',flexWrap:'wrap',alignItems:'flex-start',justifyContent:'flex-start'});
  slider.oninput=()=>{outputZoom=Number(slider.value);fit()};
  value.onclick=()=>{outputZoom=100;slider.value=100;fit()};
  grid.previousElementSibling.append(label,value);fit()
 };

 workspaceUI080.showOutputRasters=()=>{
  modal('Индивидуальные растры выходов','<p>Server.Out=W×H через точку с запятой. Пустое поле — стандартный растр. Ручные назначения не перемещаются автоматически.</p><textarea id="raster080" rows="5" class="wide">'+safe(rasterText080())+'</textarea>',()=>{const value=$('#raster080').value.trim();try{feedRasters0534(project.server,value);change(()=>project.feedRaster080=value);say('Растры сохранены. Проверь конфликты; для новой раскладки выбери Auto Pack.','good')}catch(e){say(e.message,'warn');return false}},'Сохранить')
 }
}
try{installRaster080()}catch(e){console.error('Raster 080 initialization',e)}
 // D3PB_RASTER_080_END

})();

// D3PB_UI_060_BEGIN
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
window.alphaLabels=hybridLabels();
function hybridMenus(groups){
 const labels=hybridLabels(),translate=x=>Object.hasOwn(labels,x)?labels[x]:x;
 return groups.map(g=>({title:translate(g.title),items:g.items.map(i=>({...i,title:translate(i.title)}))}))
}


;(function installUI060(){
const style=document.createElement('style');
style.textContent="/* D3 Project Builder Alpha – shared visual tokens and base controls. */\n:root, body.hybrid {\n  color-scheme: dark;\n  --bg: #191919;\n  --panel: #262626;\n  --panel2: #303030;\n  --line: #393939;\n  --accent: #929292;\n  --text: #e4e4e4;\n  --muted: #a3a3a3;\n  --surface-deep: #1d1d1d;\n  --surface-hover: #383838;\n  --surface-active: #454545;\n  --line-strong: #515151;\n  --text-bright: #f0f0f0;\n  --good: #76b78c;\n  --warn: #d2ae6c;\n  --bad: #c77a74;\n  --selection: #d4a563;\n  --selection-bg: #40382e;\n  --radius-control: 3px;\n  --radius-window: 4px;\n  --control-height: 26px;\n  --font-ui: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;\n  --font-number: ui-monospace, Menlo, Consolas, monospace;\n}\nbody.hybrid {\n  font-family: var(--font-ui);\n  font-size: 12px;\n  background: var(--bg);\n  color: var(--text);\n}\nbody.hybrid button,\nbody.hybrid select,\nbody.hybrid input:not([type=checkbox],[type=radio],[type=range],[type=color]),\nbody.hybrid textarea {\n  min-height: var(--control-height);\n  border: 1px solid var(--line);\n  border-radius: var(--radius-control);\n  background: var(--panel2);\n  color: var(--text);\n  font-family: var(--font-ui);\n}\nbody.hybrid button:hover:not(:disabled),\nbody.hybrid select:hover:not(:disabled) {\n  background: var(--surface-hover);\n  border-color: var(--line-strong);\n}\nbody.hybrid button:focus-visible,\nbody.hybrid select:focus-visible,\nbody.hybrid input:focus-visible,\nbody.hybrid textarea:focus-visible {\n  outline: 1px solid var(--accent);\n  outline-offset: 1px;\n}\nbody.hybrid button:disabled { opacity: .46; }\nbody.hybrid input[type=number] { font-family: var(--font-number); font-variant-numeric: tabular-nums; }\nbody.hybrid input[type=range], body.hybrid input[type=checkbox], body.hybrid input[type=radio] { accent-color: var(--accent); }\nbody.hybrid button.primary { background: var(--surface-active); color: var(--text-bright); border: 1px solid var(--line-strong); }\nbody.hybrid button.danger { color: var(--bad); }\nbody.hybrid .good { color: var(--good); }\nbody.hybrid .warn { color: var(--warn); }\nbody.hybrid .bad { color: var(--bad); }\nbody.hybrid dialog { background: var(--panel); border: 1px solid var(--line-strong); border-radius: var(--radius-window); box-shadow: 0 8px 26px #0006; }\nbody.hybrid dialog::backdrop { background: #0008; }\nbody.hybrid .section { border-color: var(--line); }\n\n#hyTop,#hySub,body.hybrid .toolbar .workspace-tabs,body.hybrid #iceStudio0528{display:none!important}\n\nbody.hybrid header,body.hybrid .toolbar{background:var(--panel);padding:6px 14px;min-height:32px;border-bottom:1px solid var(--line)}\nbody.hybrid .toolbar{background:var(--surface-deep);padding-block:0;gap:4px;flex-wrap:wrap}\nbody.hybrid #hyTop,body.hybrid #hySub{display:flex!important;align-items:center;gap:4px}\n#hyTop button,#hySub button{background:transparent;border:0;color:var(--muted);font-weight:550;padding:5px 9px;font-size:13px;border-radius:var(--radius-control)}\n#hyTop button{height:32px;border-radius:0;border-bottom:2px solid transparent}\n#hyTop .chosen{color:var(--text);border-color:var(--accent)}\n#hySub{flex:none;padding:6px 14px;background:var(--panel);border-bottom:1px solid var(--line)}\n#hySub button{font-size:12px;padding:6px 12px}\n#hySub span{margin-left:auto;color:var(--muted);font-size:11px}\n#hyTop button:hover,#hySub button:hover,#hySub .chosen{background:var(--surface-hover);color:var(--text)}\nbody.hybrid .global-tools{gap:6px;flex-wrap:wrap}\nbody.hybrid .global-tools>button,body.hybrid .compactMore050>summary{padding:7px 10px;border-radius:var(--radius-control);background:var(--panel2);color:var(--text);border:1px solid var(--line)}\nbody.hybrid .global-tools>.primary,body.hybrid dialog button.primary{background:var(--surface-active);color:var(--text);border-color:var(--line-strong);font-weight:650}\nbody.hybrid .global-tools>.primary{order:10}\nbody.hybrid aside,body.hybrid .stage-actions,body.hybrid .viewbar{background:var(--panel)}\nbody.hybrid dialog{background:var(--panel);color:var(--text);border:1px solid var(--line-strong);border-radius:var(--radius-window);padding:12px;box-shadow:0 8px 26px #0006}\nbody.hybrid dialog::backdrop{background:#0008}\nbody.hybrid dialog .section,body.hybrid .projectCard300{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius-window);padding:14px;margin:10px 0}\nbody.hybrid dialog summary{cursor:pointer;color:var(--text);font-weight:600}\nbody.hybrid dialog h3{color:var(--text)}\nbody.hybrid .home300 h2{font-size:20px;letter-spacing:-.7px}\nbody.hybrid .home300 .note:first-of-type{color:var(--accent)}\nbody.hybrid dialog.hySync{width:min(770px,95vw);max-width:95vw;max-height:92vh}\nbody.hybrid dialog.hyIce{width:98vw;max-width:98vw;height:97vh;max-height:97vh;padding:22px 4vw}\nbody.hybrid .hyIce #modalBody{max-width:1440px;margin:auto}\nbody.hybrid .hyIce h2,body.hybrid .hySync h2{font-size:17px;margin:0 0 15px}\nbody.hybrid .hyIce .row{flex-wrap:wrap}\nbody.hybrid .hySync #mode057{display:block;width:100%;margin:7px 0 12px;font-size:14px}\n.hyGuide{line-height:1.55;max-width:720px}\n.hyGuide h3{margin:18px 0 4px}\n.hyGuide p{margin:4px 0 8px}\n@media(max-width:1100px){#hyTop button{padding:6px 8px;font-size:12px}body.hybrid .global-tools>button{padding:6px;font-size:11px}body.hybrid .global-tools{gap:3px}}\nbody.hybrid .worktitle025,body.hybrid .projjump025{display:none!important}\nbody.hybrid .tree-actions button{padding-inline:6px}\n/* Hybrid 02 */\n:root:has(body.hybrid){--leftW:clamp(195px,17vw,265px);--rightW:clamp(246px,21vw,322px)}body.hybrid{font-size:12px}\nbody.hybrid header{height:38px;padding:4px 10px;background:var(--panel);gap:6px}\nbody.hybrid header .brandmark{background:var(--accent);color:var(--bg);font-weight:900;padding:6px;border-radius:var(--radius-control)}\nbody.hybrid header .brand small{display:none}\nbody.hybrid header .primary,#hyTop button{display:inline-flex;align-items:center;gap:8px}\nbody.hybrid header .primary{background:var(--surface-active);color:var(--text);border:1px solid var(--line-strong);border-radius:var(--radius-control);padding:4px 9px;font-weight:650;font-size:13px}\nbody.hybrid .toolbar{padding:0 12px;background:var(--panel);justify-content:flex-start}\nbody.hybrid .global-tools{margin-left:auto}\nbody.hybrid #hySub{order:5;flex:1 0 57%;border:0;padding:4px 0;background:none}\nbody.hybrid #hySub span{display:none}\nbody.hybrid .stage-actions{order:6;flex:0 1 auto;padding:2px 0;min-height:32px;border:0;gap:5px}\nbody.hybrid .stage-actions .command-group{margin:0;padding:0;border:0}\nbody.hybrid .toolbar .stage-actions select{max-width:118px}\nbody.hybrid .heading{font-size:14px;letter-spacing:0;text-transform:none;padding:8px 10px;background:var(--panel)}\nbody.hybrid .tree-group024 summary{background:none;color:var(--muted);text-transform:none;letter-spacing:0;font-size:12px;margin:6px 0}\nbody.hybrid .tree-row{height:26px;border:0;border-radius:var(--radius-control);margin:1px 5px;padding:0 9px;font-size:13px}\nbody.hybrid .tree-row.active{background:var(--selection-bg);color:var(--selection)}\nbody.hybrid .tree-row .vis{background:transparent;color:var(--muted)}\nbody.hybrid #inspector .section,body.hybrid .hyMaterial{margin:0;padding:8px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:var(--panel)}\nbody.hybrid #inspector h3{font-size:13px;letter-spacing:0;text-transform:none;margin:0 0 12px}\nbody.hybrid .inspector024{padding:14px;color:var(--accent)}\nbody.hybrid #inspector input:not([type=checkbox],[type=range],[type=color]){background:var(--bg);border:1px solid var(--line);border-radius:var(--radius-control);min-height:26px}\n.hyMaterial{padding:10px}.hyChoices{display:flex;gap:6px;margin-bottom:12px}.hyChoices button{flex:1;padding:8px}.hyChoices .chosen{color:var(--text);background:var(--surface-active);border-color:var(--line-strong)}\n.hyMaterial label{display:block;color:var(--muted)}.hyMaterial output{float:right;color:var(--accent)}.hyMaterial input{width:100%;margin:12px 0;accent-color:var(--accent)}.hyMaterial small{color:var(--muted)}\n#hyCamera{display:none}body.hybrid #hyCamera{display:inline-block;width:110px}\nbody.hybrid .viewbar{padding:7px;gap:5px;background:var(--surface-deep)}\nbody.hybrid .viewbar label{font-size:11px}\nbody.hybrid .viewbar label:has(input:checked){color:var(--text)}\nbody.hybrid .viewbar #moveAxis{width:72px}\nbody.hybrid .viewbar #gizmoMode{width:85px}\nbody.hybrid dialog.hyIce{width:100vw;max-width:100vw;height:100vh;max-height:100vh;border:0;border-radius:0;padding:20px}\nbody.hybrid .hyIce #modalBody{display:grid;grid-template-columns:185px minmax(0,1fr) 220px;height:calc(100vh - 150px);max-height:none;gap:14px;overflow:hidden}\n.hySteps,.hyBody,.hyCard{overflow:auto;min-width:0}\n.hySteps,.hyCard{background:var(--panel);border-radius:var(--radius-window);padding:10px;color:var(--muted);white-space:pre-line;line-height:1.55}\n.hySteps button{display:block;text-align:left;width:100%;background:transparent;border:0;padding:14px 8px;font-size:13px;margin:3px 0}\n.hySteps button.now,.hyRows .now{background:var(--surface-active);color:var(--text)}\n.hyCard{padding:16px}.hyCard b{display:block;color:var(--text);font-size:15px;overflow-wrap:anywhere}\n.hyCard select{width:100%;font-size:16px}\n#iceMapView0530 circle{cursor:pointer;r:6px}\n#iceMapView0530 circle.now{stroke:var(--selection);stroke-width:6;r:9px}\n#iceMapView0530 text{pointer-events:none}\n.hyIce [hidden],.hySync [hidden]{display:none!important}\n.hyFlow{display:flex;gap:9px;margin:14px 0}\n.hyFlow span{flex:1;border-top:2px solid var(--line);padding:8px;color:var(--muted)}\n.hyFlow .now{color:var(--accent);border-color:var(--accent)}\n.hyRows button{display:grid;grid-template-columns:26px 1fr 1.3fr;align-items:center;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);padding:12px;white-space:normal}\n.hyRows button small{text-align:right;color:var(--muted);font-size:12px}\n.hyNext,#hyBack{margin-top:10px;padding:10px;width:100%}\n.hySummary{white-space:pre-line;padding:15px;margin-bottom:10px;background:var(--selection-bg);color:var(--text);line-height:1.6;overflow-wrap:anywhere}\n.hySync #mode057{max-width:100%}\nbody.hybrid .server,body.hybrid .feedtop{background:var(--panel);border-color:var(--line)}\n@media(max-width:1150px){body.hybrid .hyIce #modalBody{grid-template-columns:150px minmax(0,1fr) 179px}body.hybrid .global-tools{gap:2px}body.hybrid .toolbar #hySub{flex-basis:51%}body.hybrid #hyTop button{padding-inline:7px}}\n#hyOverview{display:none}.hyOver .center{position:relative}\n.hyOver .center>#hyOverview{position:absolute;inset:0;display:grid;grid-template-columns:clamp(180px,17vw,265px) minmax(0,1fr) clamp(215px,21vw,322px);background:var(--bg);z-index:18}\n#hyOverview>*{padding:18px;overflow:auto;min-width:0}\n#hyOverview h2{margin:0 0 16px;font-size:16px}\n#hyOverview aside{border:1px solid var(--line);padding:17px 11px}\n#hyOverview button{display:block;width:100%;text-align:left;background:var(--panel);border:1px solid transparent;padding:10px;margin-bottom:4px;white-space:normal;overflow-wrap:anywhere;border-radius:var(--radius-control)}\n#hyOverview button:hover,#hyOverview .now{border-color:var(--accent);color:var(--accent);background:var(--surface-active)}\n#hyOverview p{color:var(--muted);white-space:pre-line;line-height:1.55;overflow-wrap:anywhere}\n#hyOverview img{display:block;width:100%;height:45vh;object-fit:contain;background:var(--bg);margin:0 0 16px}\n#hyOverview select{width:100%;margin-bottom:12px}\n.hyServers{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:13px}\n.hyServers section{display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:12px;background:var(--panel);border:1px solid var(--line);border-radius:var(--radius-window)}\n.hyServers section>b{grid-column:1/-1;margin-bottom:6px}\n#hyOverview .hyServers button{background:var(--panel2);line-height:1.6}\n#hyOverview .hyServers button.vacant{background:transparent;border:1px dashed var(--line-strong)}\n.hyServers button b{display:block;color:var(--accent)}\n.hyServers small{color:var(--muted)}\n.hyTrack{position:relative;height:24px;margin-top:8px;background:var(--bg)}\n.hyTrack i{position:absolute;background:var(--surface-active);border:1px solid var(--line-strong);top:0;bottom:0}\n.hyMaterial .wide{margin-top:12px;width:100%;padding:8px}\n.hySync #mode057,.hySync label:has(>#mode057){display:none!important}\nbody.hybrid .hySync .section{padding:11px}\n.hySync .hyRows button{padding:10px 8px}\n.hySync .hyRows button b{text-align:left}\n.hyCard button{white-space:normal;width:100%}\nbody.hybrid .hyIce #iceMapView0530 svg{max-height:49vh}\nbody.hybrid .hyIce .section[hidden]{display:none!important}\nbody.hybrid header #save{background:var(--panel);color:var(--text);border-color:var(--line)}\n\n/* Projects: isolate the sidebar and card grid from intrinsic button/input widths. */\nbody.hybrid .home300{box-sizing:border-box;width:min(920px,94vw);max-height:92vh;overflow:auto}\nbody.hybrid .homeLayout300{grid-template-columns:minmax(0,230px) minmax(0,1fr);gap:20px;align-items:start}\nbody.hybrid .homeLayout300>*,body.hybrid .homeActions300>*{min-width:0;max-width:100%;box-sizing:border-box}\nbody.hybrid .homeActions300{grid-template-columns:minmax(0,1fr)}\nbody.hybrid .homeActions300 button,body.hybrid .homeActions300 input{width:100%;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;box-sizing:border-box}\nbody.hybrid .projectsList300{grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:10px;padding:2px;max-height:54vh}\nbody.hybrid .projectsList300>div{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;align-content:start;min-width:0}\nbody.hybrid .home300 .projectCard300{width:100%;min-width:0;max-width:100%;min-height:84px;box-sizing:border-box;margin:0;overflow-wrap:anywhere;white-space:normal}\nbody.hybrid .projectsList300>div>.danger{justify-self:end;margin:0;max-width:100%}\n@media(max-width:680px){body.hybrid .homeLayout300{grid-template-columns:minmax(0,1fr);gap:14px}body.hybrid .projectsList300{max-height:36vh}}\n";
document.head.append(style);
const HYBRID_GUIDE="<article class=\"hyGuide\"><h3>Первый запуск</h3><p>Запусти D3 Project Builder.app. В окне «Мои проекты» выбери «Демо ледовой арены» или «Открыть .d3pb…».</p><p>Кнопка «Проекты» возвращает в библиотеку. «Сохранить в библиотеку» сохраняет локальный проект. «Сохранить копию…» выгружает отдельный файл .d3pb. Папки Projects и Reports находятся в ~/Documents/D3 Project Builder. Обновления доступны в меню Disguise.</p><h3>Сцена и проекция</h3><p>В разделе «Сцена» выбери «Объекты». Слева выбери объект, справа проверь размеры и положение. Добавляй LED и поверхности с панели сцены. В меню macOS «Создать» доступны проекторы, PNG и импорт OBJ. Через «Камера» переключай виды. «Вписать» возвращает сцену в кадр.</p><p>«Сцена» → «Проекция» открывает инструменты проектирования в той же 3D-сцене. Выбери проектор, проверь оптику и назначенные поверхности. В меню «Проекторы» доступны групповая настройка, оптимизация и автоматическое заполнение. «Объекты» возвращает обычный режим.</p><h3>Лёд и полотно</h3><p>В разделе «Сцена» выбери поверхность в дереве слева. Справа в «Вид поверхности» нажми «Лёд» или «Полотно». У ледовых поверхностей с названием ICE или «Лёд» и сохранённой калибровки по умолчанию видна хоккейная разметка. Для других поверхностей исходный вид сохраняется.</p><p>Нажми «+ PNG на поверхность» и выбери файл. Включи «Контент» в панели 3D. В режиме «Лёд» прозрачность по умолчанию 30%, в режиме «Полотно» 0%. При 100% PNG полностью скрыт. Собственная прозрачность файла учитывается дополнительно. Положение и размер изображения настраиваются в «Контент» → «Раскладка». Если поверхность уже использует раскладку, назначение областей проверь там.</p><p>На льду сдвинь ползунок вправо, чтобы отчётливее видеть разметку. Выбор сохраняется в проекте. Подложка и её скругление служат для предпросмотра в 3D. Они не меняют физический контур, UV, оптику, монтажные размеры и сигнал Designer. При просмотре калибровки приоритет имеет её собственная визуализация.</p><h3>Контент</h3><p>В «Обзоре» выбери материал слева и поверхность справа. В центре виден исходный PNG. «Вид на сцене» возвращает к результату на поверхности. «Библиотека PNG» открывает изображения. В «Раскладке» выбери поверхность и проверь привязку изображения и маски. «Слои» открывают прежнюю панель Layers. На «Шкале времени» проверь дорожки, начало и длительность клипов. Эти действия локальные.</p><h3>Выходы и виртуальный план</h3><p>На вкладке «Выходы» откроется виртуальный план. Нажми две карточки для обмена содержимым выходов. Повторный щелчок по первой отменяет выбор. В «Раскладке выходов» проверь количество серверов, выходов и разрешение. Разложи прямоугольники по выходам. Нажми «План Feeds» и убедись, что выбран «Виртуальный план · без записи». Нажми «Рассчитать локально». Проверь предупреждения о размерах, пересечениях и нехватке выходов. Для выгрузки используй «План CSV».</p><p>Для этой проверки подключение к Designer не требуется. Head 0 зарезервирован для интерфейса. Не переключайся на физические выходы для проверки макета. Кнопка отката касается реальной сцены Designer.</p><h3>Калибровка льда</h3><p>«Калибровка» открывает полноэкранную панель прежнего Ice Calibration. Выбери поверхность или создай ледовую площадку. Задай размеры, назначь проекторы или используй авторасстановку. Для предварительного просмотра нажми «Рассчитать точки и сетку». Можно сразу нажать «Сохранить в сцене как Screen2 OBJ». Если сетки нет или геометрия изменилась, программа пересчитает её перед подтверждением. Для выгрузки отдельного файла открой «Маркеры» и нажми OBJ. Сохрани результат в локальной сцене как Screen2 OBJ, если хочешь оставить его в проекте. Перед закрытием сохрани нужные расчёты. Крестик возвращает к предыдущему разделу.</p><p>После расчёта выбери «Маркеры». Нажми точку на карте или выбери ID справа. В карточке показаны размеры для рулетки. Раздел «Разметка» открывает также калькулятор двух рулеток. В карте проверь точки P для QuickCal и независимые C для проверки швов. Поворот и отражения меняют только вид карты. Для печати выгрузи монтажную карту, открой HTML в браузере и нажми ⌘P. Доступны ведомость, карточки и CSV. Не путай расстояние вдоль оси с прямой диагональю от A или B.</p><p>Для работы на площадке сохранены измерения рулетками, QuickCal, пульт планшета, блокировка калибровки и Dynamic Blend. Не снимай блокировку для обхода предупреждений. Проверку швов выполняют после измерений C. Для локального теста пропусти команды подключения и передачи.</p><h3>Синхронизация</h3><p>Кнопка «Синхронизация» открывает настройки. Выбери одну строку с нужным объёмом переноса. Для виртуальной раскладки используй «Только выходы». Для реальной передачи открой «Подключение», проверь адрес и нажми «Проверить подключение и сцену». На втором шаге проверь идентичность проекта и Stage. Это проверка подключения, подробное сравнение всех объектов не выполняется. Начало синхронизации запускает штатные проверки и подтверждение. Итог смотри в «Результате» и журнале. Параметры подключения, выходов, дополнительные настройки и журнал раскрываются отдельно. Запись в Designer возможна. Для знакомства с интерфейсом ограничься виртуальным планом.</p><p>Перед реальным переносом проверь резервную копию, Solo, адрес, проект и Stage. При несовпадении остановись. Если Designer не зарегистрировал ресурс и показывает WAIT_REOPEN, сохрани отчёт и проверь регистрацию перед повтором. В этой версии всё ещё может потребоваться переоткрытие проекта.</p><h3>Как сравнить с прежним интерфейсом</h3><p>«Классика» показывает прежнюю панель вкладок с тем же открытым проектом. «Гибрид» возвращает новую навигацию. Прежняя базовая калибровка доступна через меню «Вид». Для проверки сохранения экспортируй копию, открой её снова и сравни объекты, назначения проекторов, PNG, шкалу, выходы и сохранённые точки.</p><p>Если заметишь ошибку, запиши раздел, действие и ожидаемый результат. Для проблемы с синхронизацией приложи отчёт без сетевых адресов и личных данных.</p></article>";
// Only the stage renderer enters this scope. Feed raster and export use normal media.
// Alpha-preserving variants of the editor's direct, mapped, layered and mask passes.
function directObjectMedia(o){if(!mediaShow||!o)return null;let a=mediaAsset(o.mediaId),el=mediaElement(a),[W,H]=resolution(o);if(!a||!mediaReady(el)||W<1||H<1)return null;let mask=o.type==='mask'?texture(o):null;if(o.type==='mask'&&!mask)return null;let key='hyView:'+'obj:'+o.id+':'+a.id+':'+W+':'+H+':'+(o.mediaFit||'native')+':'+(a.kind==='video'?mediaTick:0);let r=mediaFrameCache.get(key);if(r)return r;let [w,h]=mediaSize(W,H),c=mediaCanvas(w,h),g=c.getContext('2d');mediaFit(g,el,w,h,W,H,o.mediaFit||'native');if(mask){g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0,w,h)}if(mediaFrameCache.size>100)mediaFrameCache.clear();mediaFrameCache.set(key,c);return c}
const layerBaseMedia=function(o,force=false){if(!o||(!mediaShow&&!force))return null;if(!Array.isArray(o.contentMap)){if(force&&!mediaShow){let prev=mediaShow;try{mediaShow=true;return directObjectMedia(o)}finally{mediaShow=prev}}return directObjectMedia(o)}let [W,H]=resolution(o);if(!W||!H)return null;let key='hyView:'+'mapped:'+o.id+':'+W+':'+H+':'+JSON.stringify(o.contentMap)+':'+mediaTick;let old=mediaFrameCache.get(key);if(old)return old;let [w,h]=mediaSize(W,H,2400);let c=mediaCanvas(w,h),g=c.getContext('2d');g.imageSmoothingEnabled=false;for(let r of o.contentMap){let a=mediaAsset(r.assetId);if(!mapValid(r,a,W,H))continue;let el=mediaElement(a);if(!mediaReady(el))continue;if(meshValid0216(r.warpMesh)){let v=mapVertices0214(r,a,W,H);for(let i=0;i<v.length;i+=12){let dst=[],src=[];for(let j=i;j<i+12;j+=4){dst.push([v[j]*w,v[j+1]*h]);src.push([v[j+2]*a.w,v[j+3]*a.h])}mediaTriangle(g,el,dst,src)}continue}g.save();g.scale(w/W,h/H);g.translate(r.dx+r.dw/2,r.dy+r.dh/2);g.scale(r.flipX?-1:1,r.flipY?-1:1);g.rotate(rad(r.rot||0));let turn=(r.rot||0)%180!==0,dw=turn?r.dh:r.dw,dh=turn?r.dw:r.dh;g.drawImage(el,r.sx,r.sy,r.sw,r.sh,-dw/2,-dh/2,dw,dh);g.restore()}if(o.type==='mask'){let m=texture(o);if(m){g.globalCompositeOperation='destination-in';g.drawImage(m,0,0,w,h)}}if(mediaFrameCache.size>100)mediaFrameCache.clear();mediaFrameCache.set(key,c);return c};
const maskBase=function(o,force=false){if(!o||(!mediaShow&&!force))return null;let layers=layerList(o).filter(x=>x.enabled&&mediaAsset(x.assetId)),clips=activeClips(o);if(!layers.length&&!clips.length)return layerBaseMedia(o,force);let [W,H]=resolution(o);if(!W||!H)return null;let key='hyView:'+'composite:'+o.id+':'+mediaTick;let old=mediaFrameCache.get(key);if(old)return old;let [w,h]=mediaSize(W,H,2400),c=mediaCanvas(w,h),g=c.getContext('2d'),base=layerBaseMedia(o,force);if(base)g.drawImage(base,0,0,w,h);for(let l of layers)layerDraw(g,mediaElement(mediaAsset(l.assetId)),l,w,h,W,H);for(let {c:l,t,r} of clips){let a=mediaAsset(l.assetId),el=clipElement(a,t.id+':'+l.id,r.time-l.start+(l.inPoint||0),r.playing);if(l.fit==='mapping'&&Array.isArray(o.contentMap)){for(let region of o.contentMap)layerDraw(g,el,{...l,region},w,h,W,H)}else layerDraw(g,el,{...l,fit:l.fit==='mapping'?'native':l.fit},w,h,W,H)}if(o.type==='mask'){let m=texture(o);if(m){g.globalCompositeOperation='destination-in';g.drawImage(m,0,0,w,h)}}mediaFrameCache.set(key,c);return c};
const hyAlphaMedia=function(o,force=false){let base=maskBase(o,force);if(!o?.opacityMask022||(!mediaShow&&!force))return base;let a=mediaAsset(o.opacityMask022.id),im=a&&mediaElement(a);if(!a||!mediaReady(im))return base;let [W,H]=resolution(o);if(!W||!H)return base;let key='hyView:'+'opacity022:'+o.id+':'+mediaTick+':'+o.opacityMask022.id+':'+o.opacityMask022.mode,old=mediaFrameCache.get(key);if(old)return old;let [w,h]=mediaSize(W,H,2400),c=mediaCanvas(w,h),g=c.getContext('2d'),m=mediaCanvas(w,h),mg=m.getContext('2d',{willReadFrequently:true});if(base)g.drawImage(base,0,0,w,h);else{g.fillStyle='#fff';g.fillRect(0,0,w,h)}mg.drawImage(im,0,0,w,h);if(o.opacityMask022.mode!=='alpha'){let d=mg.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){let l=(.2126*d.data[i]+.7152*d.data[i+1]+.0722*d.data[i+2])/255;d.data[i+3]*=o.opacityMask022.mode==='white'?l:1-l}mg.putImageData(d,0,0)}g.globalCompositeOperation='destination-in';g.drawImage(m,0,0);mediaFrameCache.set(key,c);return c};
const hyFrames=new WeakMap();
function hySurface(o,p=project){
 return o&&(o.type==='surface'||o.type==='model'&&p.ice0528?.surfaceId===o.id)
}
function hyStyle(o,p=project){
 const ice=p.ice0528?.surfaceId===o.id||/(^|[^a-zа-яё])(ice|л[её]д)([^a-zа-яё]|$)/i.test(o.name);
 return o.hyView||{kind:ice?'ice':'plain',opacity:ice?70:100}
}
function hyTexture(o){
 if(!hySurface(o))return objectMedia(o);
 const style=hyStyle(o);
 if(style.kind==='plain'&&style.opacity===100)return objectMedia(o);
 const layer=hyAlphaMedia(o)
 const [W,H]=resolution(o),[w,h]=layer?[layer.width,layer.height]:mediaSize(W||1200,H||600,1536);
 const key=[w,h,style.kind,style.opacity,o.color].join('/');
 const old=hyFrames.get(o);
 if(old?.key===key&&old.layer===layer)return old.canvas;
 const canvas=mediaCanvas(w,h),g=canvas.getContext('2d');
 g.fillStyle=style.kind==='ice'?'#c5e1ed':o.color||'#e4e9ec';g.fillRect(0,0,w,h);
 if(style.kind==='ice'){
  g.save();g.scale(w/1200,h/600);
  for(const x of [65,400,600,800,1135]){
   g.fillStyle=x===400||x===800?'#4785bc':'#c96a7c';g.fillRect(x-2,0,4,600)
  }
  for(const [x,y] of [[600,300],[175,158],[175,442],[1025,158],[1025,442]]){
   g.strokeStyle=x===600?'#4785bc':'#c96a7c';g.lineWidth=3;g.beginPath();g.arc(x,y,82,0,2*Math.PI);g.stroke();g.fillStyle=g.strokeStyle;g.beginPath();g.arc(x,y,6,0,2*Math.PI);g.fill()
  }
  if(o.type==='surface'){
   g.globalCompositeOperation='destination-in';g.beginPath();g.roundRect(0,0,1200,600,154);g.fill()
  }
  g.restore()
 }
 if(layer){if(style.kind==='ice'&&o.type==='surface')g.globalCompositeOperation='source-atop';g.globalAlpha=style.opacity/100;g.drawImage(layer,0,0,w,h)}
 hyFrames.set(o,{key,layer,canvas});return canvas
}
;(function(){
 const load=loadProject;
 loadProject=function(raw){
  const p=load(raw),src=JSON.parse(raw),values=new Map(src.objects.map(o=>[o.id,o.hyView]));
  for(const o of p.objects){
   const v=values.get(o.id);delete o.hyView;
   if(v&&hySurface(o,p)&&['ice','plain'].includes(v.kind)&&Number.isFinite(v.opacity))o.hyView={kind:v.kind,opacity:Math.max(0,Math.min(100,v.opacity))}
  }
  return p
 };
 const inspect=renderInspector;
 renderInspector=function(){
  inspect.apply(this,arguments);
  const o=obj();if(!hySurface(o)||tab!=='stage')return;
  const v=hyStyle(o),section=document.createElement('section');
  section.className='hyMaterial';
  section.innerHTML='<h3>Вид поверхности</h3><div class="hyChoices"><button id="hyIceView">Лёд</button><button id="hyPlain">Полотно</button></div><label>Прозрачность PNG <output></output><input type="range" min="0" max="100" step="1" id="hyAlpha"></label><small>Только вид в 3D · без изменений Feeds</small>';
  const host=$('#inspector');host.insertBefore(section,host.querySelector('.inspector024')?.nextSibling||host.firstChild);
  const add=document.createElement('button');add.textContent='+ PNG на поверхность';add.className='wide';
  add.onclick=()=>{if(Array.isArray(o.contentMap)){switchTab('mapping');$('#mapImport')?.click()}else pickMedia(o.id)};
  section.append(add);
  const slider=section.querySelector('input'),out=section.querySelector('output');
  for(const [i,b] of [...section.querySelectorAll('.hyChoices button')].entries()){
   const kind=i?'plain':'ice';
   b.classList.toggle('chosen',v.kind===kind);
   b.onclick=()=>{if(v.kind!==kind)change(()=>{o.hyView={kind,opacity:kind==='ice'?70:100}})}
  }
  slider.value=100-v.opacity;out.textContent=slider.value+' %';
  slider.oninput=()=>{
   out.textContent=slider.value+' %';
   const prev=o.hyView;
   try{o.hyView={kind:v.kind,opacity:100-Number(slider.value)};draw()}
   finally{if(prev)o.hyView=prev;else delete o.hyView}
  };
  slider.onchange=()=>change(()=>{o.hyView={kind:v.kind,opacity:100-Number(slider.value)}})
 }
})();

// All three stage renderers query the calibration preview hook before objectMedia.
const originalPlane=calibratedPlaneMedia;
calibratedPlaneMedia=function(o){
 const image=originalPlane(o);
 if(image||!hySurface(o))return image;
 const style=hyStyle(o);
 return style.kind==='ice'||style.opacity!==100?hyTexture(o):null
};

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

})();
