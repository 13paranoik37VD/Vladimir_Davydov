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
