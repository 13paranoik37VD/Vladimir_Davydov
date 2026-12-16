// Per-port rasters: local planning only.
function feedRasterFor080(cfg,overrides,index,t=null){return overrides[index]||(t?.dedicated?[t.fullW,t.fullH]:[cfg.width,cfg.height])}
function feedPlacement080(cfg,objects,overrides,t,all){
 if(t.out===null)return '';
 if(!Number.isSafeInteger(t.out)||t.out<0||t.out>=cfg.count*cfg.outputs)return 'Выход больше не существует';
 const o=objects.get(t.id);if(!isFeedSource(o))return 'Не физический источник';
 if(![t.sx,t.sy,t.w,t.h,t.x,t.y,t.fullW,t.fullH].every(Number.isSafeInteger)||t.sx<0||t.sy<0||t.w<=0||t.h<=0||t.sx+t.w>t.fullW||t.sy+t.h>t.fullH)return 'Некорректный прямоугольник';
 const dedicated=o.type==='projector'&&!cfg.split,[W,H]=feedRasterFor080(cfg,overrides,t.out,{...t,dedicated});
 if(t.x<0||t.y<0||t.x+t.w>W||t.y+t.h>H)return 'За границей растра '+W+'×'+H;
 if(o.type==='projector'&&(t.sx||t.sy||t.w!==t.fullW||t.h!==t.fullH))return 'Проектор должен идти целиком';
 if(dedicated&&(t.x||t.y||t.w!==W||t.h!==H||!overrides[t.out]&&(t.w>cfg.width||t.h>cfg.height)))return 'Требуется отдельный native raster';
 const others=all.filter(a=>a.key!==t.key&&a.out===t.out);
 if(!cfg.split&&(dedicated&&others.length||others.some(a=>objects.get(a.id)?.type==='projector')))return 'Для общего выхода с проектором нужен внешний разделитель';
 if(others.some(a=>t.x<a.x+a.w&&t.x+t.w>a.x&&t.y<a.y+a.h&&t.y+t.h>a.y))return 'Пересечение прямоугольников';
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
  if(out!==null){const [W,H]=feedRasterFor080(cfg,state.overrides,out,{...t,dedicated:o?.type==='projector'&&!cfg.split});x=Math.round(x);y=Math.round(y);if(t.w<=W)x=clamp(x,0,W-t.w);if(t.h<=H)y=clamp(y,0,H-t.h)}else{x=0;y=0}
  const next={...t,out,x,y},err=placementIssue(next,sourceTiles());if(err){say(err+' — раскладка не изменена.','warn');return false}editLayout(a=>{const i=a.findIndex(v=>v.key===t.key);if(i<0)throw Error('Фрагмент устарел');a[i]=next;feedSelected=t.key},out===null?'Фрагмент снят с выхода.':'Feed Rectangle перемещён.');return true
 };
 feedDropPosition=function(d,svg,e){const p=feedPoint(svg,e),vb=svg.viewBox.baseVal,others=sourceTiles().filter(t=>t.key!==d.t.key&&t.out===Number(svg.dataset.output));return snapRect(p[0]-d.offset[0],p[1]-d.offset[1],d.t.w,d.t.h,vb.width,vb.height,others,svg,e.altKey)};
 renderFeed=function(){oldRender.apply(this,arguments);const pack=packFeeds();for(const svg of $$('#feed svg[data-output]')){const out=pack.outs[Number(svg.dataset.output)];if(!out)continue;const [w,h]=out.raster;svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.style.aspectRatio=w+'/'+h;const bg=svg.firstElementChild;if(bg?.tagName.toLowerCase()==='rect'){bg.setAttribute('width',w);bg.setAttribute('height',h)}const label=svg.parentElement.querySelector('.outlabel span');if(label)label.textContent=w+'×'+h+' · '+(100*out.items.reduce((n,t)=>n+t.w*t.h,0)/(w*h)).toFixed(1)+'%'}};
 const bar=$('.engineering070');if(bar){const b=document.createElement('button');b.textContent='Растры выходов';bar.append(b);b.onclick=()=>{
  modal('Индивидуальные растры выходов','<p>Server.Out=W×H через точку с запятой. Пустое поле — стандартный растр. Ручные назначения не перемещаются автоматически.</p><textarea id="raster080" rows="5" class="wide">'+safe(rasterText080())+'</textarea>',()=>{const value=$('#raster080').value.trim();try{feedRasters0534(project.server,value);change(()=>project.feedRaster080=value);say('Растры сохранены. Проверь конфликты; для новой раскладки выбери Auto Pack.','good')}catch(e){say(e.message,'warn');return false}},'Сохранить')
 }}
}
try{installRaster080()}catch(e){console.error('Raster 080 initialization',e)}
