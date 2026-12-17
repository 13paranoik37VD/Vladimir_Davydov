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
   const protectedObject=!!local.ice0528?.locked&&(local.ice0528.surfaceId===o.id||local.ice0528.result?.stats?.some(s=>s.id===o.id));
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
  const style=document.createElement('style');style.textContent='.engineering070{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;color:var(--muted)}.engineering070 button{font-size:11px;padding:3px 7px}.tlZoom064{overflow-x:auto;max-width:100%}';document.head.append(style);
  const bar=document.createElement('div');bar.className='engineering070';
  const state=document.createElement('span');bar.append(state);
  const mk=(label,action)=>{const b=document.createElement('button');b.textContent=label;b.onclick=action;bar.append(b);return b};
  const refresh=()=>{state.textContent=(dirty?'Есть несохранённые изменения':'Нет несохранённых изменений')+' · '+(project.ice0528?.locked?'Calibration Lock ON':'Calibration Lock OFF')};
  mk('Проверка проекта',()=>{const r=localProduction070(project,packFeeds());modal('Production Check · локальная проверка','<p>Блокирующих проблем: '+r.blocked+' · Выходы: '+r.outputs.used+'/'+r.outputs.total+'</p><pre style="white-space:pre-wrap">'+safe(r.rows.map(x=>x.status+' · '+x.area+' · '+x.message).join('\n'))+'</pre><button id="saveProduction070">JSON</button>',null,'Закрыть');$('#saveProduction070').onclick=()=>download('production_check.json',JSON.stringify(r,null,2),'application/json')});
  mk('Архив Feeds',()=>{const rows=project.feedReview062||[];if(!rows.length){say('Нет прежних назначений для сверки.','good');return}modal('Архив прежних Feeds','<p>Не используется в автоматической раскладке. Проверь назначение объекта; старые координаты сохранены для ручной сверки.</p><pre style="white-space:pre-wrap">'+safe(rows.map(t=>(project.objects.find(o=>o.id===t.id)?.name||t.id)+' · '+(t.out===null?'не назначен':'Out '+(t.out+1))+' · '+t.w+'×'+t.h).join('\n'))+'</pre><button id="archive062">Выгрузить JSON</button>',null,'Закрыть');$('#archive062').onclick=()=>download('feeds_review.json',JSON.stringify(rows,null,2),'application/json')});
  mk('Калькулятор',()=>{modal('Калькулятор','<label>Выражение</label><input id="expression064" placeholder="(1920*4)/2"><output id="result064"></output><button id="calculate064">Рассчитать</button>',null,'Закрыть');$('#calculate064').onclick=()=>{try{$('#result064').textContent=String(parseArithmetic064($('#expression064').value))}catch(e){$('#result064').textContent=e.message}};$('#expression064').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#calculate064').click()}}});
  mk('Стыки · отчёт',()=>{try{const {a}=iceCurrent0528(),r=iceError0528(a);modal('Контроль стыков · локальные измерения','<p>Допуск '+r.toleranceMm+' мм · измерено '+r.measured+' · частично '+r.partial+' · OK '+r.passed+' · FAIL '+r.failed+'</p><pre style="white-space:pre-wrap">'+safe(r.seams.map(s=>s.a+' / '+s.b+' · '+(s.pass===null?'не проверен':s.pass?'PASS':'FAIL')+' · '+(s.max===null?'—':s.max.toFixed(1)+' мм')+' · '+s.errors.length+'/'+s.checks.length).join('\n'))+'</pre><p>Фотометрия и реальные стыки требуют проверки на оборудовании.</p><button id="seamReport070">JSON</button>',null,'Закрыть');$('#seamReport070').onclick=()=>download('seam_check.json',JSON.stringify(r,null,2),'application/json')}catch(e){say(e.message,'warn')}});
  const toolbar=$('.toolbar');if(toolbar)toolbar.append(bar);refresh();
  const render=renderAll;renderAll=function(){render.apply(this,arguments);refresh()};
  setInterval(refresh,1000);
  const originalShow=renderShow;let zoom=1,scroll=0;renderShow=function(){const old=$('.tlZoom064');if(old)scroll=old.scrollLeft;originalShow.apply(this,arguments);const grid=$('.tlgrid');if(!grid)return;const wrap=document.createElement('div');wrap.className='tlZoom064';grid.before(wrap);wrap.append(grid);grid.style.minWidth=(zoom*100)+'%';wrap.scrollLeft=scroll;const controls=document.createElement('div');controls.className='row';const label=document.createElement('span');label.textContent='Масштаб времени: '+zoom+'×';controls.append(label);for(const [txt,n] of [['−',.5],['+',2],['Вписать',0]]){const b=document.createElement('button');b.textContent=txt;b.onclick=()=>{zoom=n?Math.max(1,Math.min(16,zoom*n)):1;renderShow()};controls.append(b)}wrap.before(controls)};
 }
 try{installEngineering070()}catch(e){console.error('Engineering batch initialization',e)}
 // D3PB_ENGINEERING_BATCH_END
