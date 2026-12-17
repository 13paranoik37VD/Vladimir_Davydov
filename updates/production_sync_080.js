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
  const a=p.ice0528;return !!(a?.locked&&(a.surfaceId===o.id||a.result?.stats?.some(s=>s.id===o.id)))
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
  const bar=$('.engineering070');if(!bar)return;const old=[...bar.querySelectorAll('button')].find(x=>x.textContent==='Проверка проекта');if(old)old.onclick=()=>openProductionSync080(false);
  const b=document.createElement('button');b.textContent='Smart Sync';b.onclick=()=>openProductionSync080(true);bar.append(b)
 }
 try{installProductionSync080()}catch(e){console.error('Production / Sync initialization',e)}
 // D3PB_PRODUCTION_SYNC_080_END
