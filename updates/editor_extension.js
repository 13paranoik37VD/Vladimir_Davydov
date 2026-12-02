// D3PB_EDITOR_EXTENSION 0.3.9
(function mapping039(){
'use strict';
const css=document.createElement('style');css.textContent='.mapping039-tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:5px 0}.mapping039-tools button{padding:4px 8px}.mapping039-tip{position:fixed;z-index:500;pointer-events:none;background:#171e26;color:#e5edf5;border:1px solid #79b8cf;border-radius:4px;padding:7px 10px;font:12px monospace;white-space:nowrap;box-shadow:0 4px 12px #0008}.mapping039-tip[hidden]{display:none}.mapping039-dragover{outline:2px solid #7fd8b6!important}.mapping039-live{font-variant-numeric:tabular-nums;color:#9bd7e9}.mapping039-list-note{font-size:11px;color:#aab8c5;margin:5px 0}';document.head.append(css);
const tip=document.createElement('div');tip.className='mapping039-tip';tip.hidden=true;document.body.append(tip);
let drag=null, reorder=null;
const keys=side=>side==='src'?['sx','sy','sw','sh']:['dx','dy','dw','dh'];
const limits=(o,a,side)=>side==='src'?[a.w,a.h]:resolution(o);
const valid=(o,arr)=>arr.length<=256&&arr.every(r=>mapValid(r,mediaAsset(r.assetId),...resolution(o)))&&!arr.some((r,i)=>arr.slice(0,i).some(q=>mapOverlap(r,q)));
function moved(arr,i,j){const a=clone(arr);const [r]=a.splice(i,1);a.splice(j,0,r);return a}
function swapPositions(arr,i,j){const a=clone(arr),p=a[i],q=a[j],x=p.dx,y=p.dy;if(p.dy===q.dy&&p.dh===q.dh&&(p.dx+p.dw===q.dx||q.dx+q.dw===p.dx)){const left=Math.min(p.dx,q.dx);if(p.dx<q.dx){q.dx=left;p.dx=left+q.dw}else{p.dx=left;q.dx=left+p.dw}}else if(p.dx===q.dx&&p.dw===q.dw&&(p.dy+p.dh===q.dy||q.dy+q.dh===p.dy)){const top=Math.min(p.dy,q.dy);if(p.dy<q.dy){q.dy=top;p.dy=top+q.dh}else{p.dy=top;q.dy=top+p.dh}}else{p.dx=q.dx;p.dy=q.dy;q.dx=x;q.dy=y}return a}
function choose(o,i,side){mapRegionIndex=i;snapMapSide=side;const r=mapRegions(o)[i];if(r&&side==='dst')mapAssetId=r.assetId}
function commit(o,arr,i){if(!valid(o,arr)){say('Mapping: пересечение или выход за границы. Изменения не внесены.','warn');renderMapping();return false}mediaFrameCache.clear();return mapCommit(o,arr,i)}
function showTip(e,msg){tip.textContent=msg;tip.hidden=false;tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-5,e.clientX+14))+'px';tip.style.top=Math.max(4,Math.min(innerHeight-tip.offsetHeight-5,e.clientY+16))+'px'}
function readout(q,side,g,swap){const k=keys(side);return (side==='src'?'Source':'Target')+'  X '+q[k[0]]+'  Y '+q[k[1]]+'  W '+q[k[2]]+'  H '+q[k[3]]+' px'+(g.gx!=null||g.gy!=null?'  SNAP':'')+(swap?'  SWAP':'')}
function edgeHandle(c,r,side,e,W,H){const k=keys(side),b=c.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let best=null,dist=Infinity;for(const h of [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]]){const xx=clamp((r[k[0]]+(h[0]+1)*r[k[2]]/2)*b.width/W,3,b.width-3),yy=clamp((r[k[1]]+(h[1]+1)*r[k[3]]/2)*b.height/H,3,b.height-3),d=Math.hypot(x-xx,y-yy);if(d<=7&&d<dist){dist=d;best=h}}return best}
function proposal(d,e){
 const q=clone(d.orig),dst=$('#mapCanvas_dst'),hit=document.elementFromPoint(e.clientX,e.clientY);
 const cross=d.side==='src'&&!d.handle&&(hit===dst||hit?.closest('.mapscroll')===dst?.parentElement);
 const side=cross?'dst':d.side,c=$('#mapCanvas_'+side),[W,H]=limits(d.o,d.a,side),k=keys(side),b=c.getBoundingClientRect(),p=mapXY(c,e,W,H);
 const other=d.list.filter((r,i)=>i!==d.i&&(side==='dst'||r.assetId===d.a.id)).map(r=>({x:r[k[0]],y:r[k[1]],w:r[k[2]],h:r[k[3]]}));
 let g={},swap=false,arr=clone(d.list);
 if(d.handle&&!cross){const [hx,hy]=d.handle,dx=(e.clientX-d.x)*W/b.width,dy=(e.clientY-d.y)*H/b.height,lock=e.shiftKey||!!$('#aspect023')?.checked;
  const left=q[k[0]],top=q[k[1]],right=left+q[k[2]],bottom=top+q[k[3]],ex=[0,W,...other.flatMap(r=>[r.x,r.x+r.w])],ey=[0,H,...other.flatMap(r=>[r.y,r.y+r.h])];
  const ax=hx<0?right:left,ay=hy<0?bottom:top,sx=snapAxis((hx<0?left:right)+dx,0,W,ex,snapSettings.px,snapSettings.tolerance*W/b.width,e.altKey),sy=snapAxis((hy<0?top:bottom)+dy,0,H,ey,snapSettings.px,snapSettings.tolerance*H/b.height,e.altKey);
  let w=hx?Math.max(1,hx*(sx.v-ax)):q[k[2]],h=hy?Math.max(1,hy*(sy.v-ay)):q[k[3]];
  const maxW=hx<0?right:hx>0?W-left:2*Math.min(left+q[k[2]]/2,W-left-q[k[2]]/2),maxH=hy<0?bottom:hy>0?H-top:2*Math.min(top+q[k[3]]/2,H-top-q[k[3]]/2);
  if(lock){const f=clamp(hx&&hy?(Math.abs(dx)/q[k[2]]>=Math.abs(dy)/q[k[3]]?w/q[k[2]]:h/q[k[3]]):hx?w/q[k[2]]:h/q[k[3]],Math.max(1/q[k[2]],1/q[k[3]]),Math.min(maxW/q[k[2]],maxH/q[k[3]]));w=q[k[2]]*f;h=q[k[3]]*f}
  q[k[2]]=clamp(Math.round(w),1,Math.floor(maxW));q[k[3]]=clamp(Math.round(h),1,Math.floor(maxH));q[k[0]]=hx<0?right-q[k[2]]:hx>0?left:Math.round(left+(d.orig[k[2]]-q[k[2]])/2);q[k[1]]=hy<0?bottom-q[k[3]]:hy>0?top:Math.round(top+(d.orig[k[3]]-q[k[3]])/2);
  if(hx&&sx.edge!=null&&Math.abs((hx<0?q[k[0]]:q[k[0]]+q[k[2]])-sx.edge)<1)g.gx=sx.edge;if(hy&&sy.edge!=null&&Math.abs((hy<0?q[k[1]]:q[k[1]]+q[k[3]])-sy.edge)<1)g.gy=sy.edge;
 }else{
  const x=cross?p[0]-d.fx*q.dw:q[k[0]]+(e.clientX-d.x)*W/b.width,y=cross?p[1]-d.fy*q.dh:q[k[1]]+(e.clientY-d.y)*H/b.height;
  g=snapRect(x,y,q[k[2]],q[k[3]],W,H,other,c,e.altKey);q[k[0]]=g.x;q[k[1]]=g.y;
 }
 arr[d.i]=q;
 // Swap two occupied regions without scaling. Only when both new rectangles fit.
 if(!valid(d.o,arr)&&side==='dst'&&!d.handle&&$('#swap039')?.checked){const hits=d.list.map((r,i)=>i!==d.i&&p[0]>=r.dx&&p[0]<r.dx+r.dw&&p[1]>=r.dy&&p[1]<r.dy+r.dh?i:-1).filter(i=>i>=0);if(hits.length===1){const trial=swapPositions(d.list,d.i,hits[0]);if(valid(d.o,trial)){arr=trial;swap=true;g={};}}}
 return {arr,q:arr[d.i],c,W,H,side,g,swap,ok:valid(d.o,arr),inside:hit===c||hit?.closest('.mapscroll')===c.parentElement};
}
const root=$('#mapping');
root.addEventListener('pointerdown',e=>{
 if(e.button!==0||mapTool!=='move'||drag||mapDrag)return;
 const c=e.target.closest('canvas');if(!c||!['mapCanvas_src','mapCanvas_dst'].includes(c.id))return;
 const o=mapObject(),a=mapAssetFor(o);if(!o||!a)return;const list=mapRegions(o);if(!list.length)return;
 const side=c.id.endsWith('src')?'src':'dst',k=keys(side),[W,H]=limits(o,a,side),p=mapXY(c,e,W,H),selected=list[mapRegionIndex];
 let h=selected&&(side==='dst'||selected.assetId===a.id)?edgeHandle(c,selected,side,e,W,H):null;
 let i=h?mapRegionIndex:-1;
 if(i<0)for(let j=list.length-1;j>=0;j--){const r=list[j];if((side==='dst'||r.assetId===a.id)&&p[0]>=r[k[0]]&&p[0]<=r[k[0]]+r[k[2]]&&p[1]>=r[k[1]]&&p[1]<=r[k[1]]+r[k[3]]){i=j;break}}
 if(i<0)return;const r=list[i];e.preventDefault();e.stopImmediatePropagation();
 choose(o,i,side);drag={o,a,c,side,i,list:clone(list),orig:clone(r),handle:h,id:e.pointerId,x:e.clientX,y:e.clientY,fx:clamp((p[0]-r[k[0]])/r[k[2]],0,1),fy:clamp((p[1]-r[k[1]])/r[k[3]],0,1)};mapDrag={mapping039:true};c.setPointerCapture(e.pointerId);c.style.cursor=h?'crosshair':'grabbing';mapPaint();
},true);
root.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;e.stopImmediatePropagation();const v=proposal(drag,e);mapPaint();
 // Draw full provisional destination layout, not a second copy of the moving region.
 if(v.side==='dst'){const g=v.c.getContext('2d');g.fillStyle='#080d13';g.fillRect(0,0,v.c.width,v.c.height);v.arr.forEach((r,i)=>{if(i!==drag.i)mapPreviewRect(v.c,r,'dst',v.W,v.H,true)});}
 mapPreviewRect(v.c,v.q,v.side,v.W,v.H,v.ok,v.g);for(const k of mapFields){const f=$('[data-map-field="'+k+'"]');if(f)f.value=v.q[k]}
 const msg=readout(v.q,v.side,v.g,v.swap)+(v.ok?'':' · конфликт');$('#mapping039-live').textContent=msg;showTip(e,msg);
},true);
function cancel(){if(!drag)return;const d=drag;drag=null;mapDrag=null;tip.hidden=true;if(d.c.hasPointerCapture(d.id))d.c.releasePointerCapture(d.id);renderMapping()}
root.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;e.stopImmediatePropagation();const d=drag,v=proposal(d,e);drag=null;mapDrag=null;tip.hidden=true;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<2){renderMapping();return}if(!v.inside||!v.ok){renderMapping();say('Mapping: область не изменена.','warn');return}snapMapSide=v.side;commit(d.o,v.arr,d.i)},true);
root.addEventListener('pointercancel',cancel,true);root.addEventListener('lostpointercapture',cancel,true);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag){e.preventDefault();e.stopImmediatePropagation();cancel()}},true);
let swapEnabled=true;
const render=renderMapping;renderMapping=function(){render();if(tab!=='mapping')return;const o=mapObject();if(!o||!$('#mapCanvas_dst'))return;const t=document.createElement('div');t.className='mapping039-tools';t.innerHTML='<b>Mapping 0.3.9</b><label><input id="swap039" type="checkbox"> Swap occupied</label><button id="mag039">Magnetic edges</button><button id="mapPrev039">↓ Lower</button><button id="mapNext039">↑ Raise</button><button id="swapPrev039">Swap ←</button><button id="swapNext039">Swap →</button><span id="mapping039-live" class="mapping039-live">X / Y / W / H · px</span>';$('.mapviews').before(t);$('#swap039').checked=swapEnabled;$('#swap039').onchange=e=>swapEnabled=e.target.checked;function magnet(){const b=$('#mag039');b.classList.toggle('active',!!snapSettings.edges);b.textContent='Magnetic edges: '+(snapSettings.edges?'ON':'OFF')}magnet();$('#mag039').onclick=()=>{snapSettings.edges=!snapSettings.edges;magnet();say('Magnetic edges '+(snapSettings.edges?'ON':'OFF'))};
 const list=mapRegions(o),i=mapRegionIndex;for(const [id,d,swap] of [['mapPrev039',-1,false],['mapNext039',1,false],['swapPrev039',-1,true],['swapNext039',1,true]]){const b=$('#'+id),j=i+d;b.disabled=!list[i]||j<0||j>=list.length;b.onclick=()=>commit(o,swap?swapPositions(list,i,j):moved(list,i,j),swap?i:j)}
 const rows=$$('#mapping [data-map-index]');for(const b of rows){const n=Number(b.dataset.mapIndex);b.draggable=true;b.title='Перетащи строку для изменения порядка регионов';b.ondragstart=e=>{reorder={o,from:n,kind:'region'};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(n))};b.ondragover=e=>{if(reorder?.kind==='region'&&reorder.o===o){e.preventDefault();b.classList.add('mapping039-dragover')}};b.ondragleave=()=>b.classList.remove('mapping039-dragover');b.ondragend=()=>{reorder=null;rows.forEach(x=>x.classList.remove('mapping039-dragover'))};b.ondrop=e=>{if(reorder?.kind!=='region'||reorder.o!==o)return;e.preventDefault();const from=reorder.from;reorder=null;if(from!==n)commit(o,moved(list,from,n),n);else b.classList.remove('mapping039-dragover')}}
 const note=document.createElement('p');note.className='mapping039-list-note';note.textContent='Стрелки: 1 px · Shift: пропорции при resize · Option: без Snap · Swap: обмен позициями без масштабирования. Для наложения контента используй Layers.';$('.maplist')?.append(note);
};
const layersRender=renderLayers;renderLayers=function(){layersRender();if(tab!=='layers')return;const o=obj();if(!o)return;const rows=$$('#layers [data-layer]');for(const b of rows){b.draggable=true;b.title='Перетащи для изменения порядка слоёв';b.ondragstart=e=>{reorder={kind:'layer',o,id:b.dataset.layer};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',b.dataset.layer)};b.ondragover=e=>{if(reorder?.kind==='layer'&&reorder.o===o){e.preventDefault();b.classList.add('mapping039-dragover')}};b.ondragleave=()=>b.classList.remove('mapping039-dragover');b.ondragend=()=>{reorder=null;rows.forEach(x=>x.classList.remove('mapping039-dragover'))};b.ondrop=e=>{if(reorder?.kind!=='layer'||reorder.o!==o)return;e.preventDefault();const list=layerList(o),from=list.findIndex(l=>l.id===reorder.id),to=list.findIndex(l=>l.id===b.dataset.layer);reorder=null;if(from>=0&&to>=0&&from!==to){activeLayer=list[from].id;change(()=>o.previewLayers=moved(list,from,to))}else b.classList.remove('mapping039-dragover')}}};
const oldButton=$$('.global-tools button').find(b=>b.textContent.trim()==='Updates');
if(oldButton){oldButton.textContent='Legacy Updates';oldButton.title='Старый механизм: полная замена редактора. Не использовать для интеграции 0.3.7/0.3.8.'}
const update=document.createElement('button');update.type='button';update.textContent='GitHub Updates';update.onclick=async()=>{if(update.disabled)return;update.disabled=true;try{const info=await fetch('/bridge/info',{cache:'no-store'}).then(r=>r.json());const call=async (action,expected)=>{const r=await fetch('/bridge/editor/extension',{method:'POST',headers:{'X-D3PB-Token':info.token,'Content-Type':'application/json'},body:JSON.stringify({action,expected})});const v=await r.json();if(!r.ok||v.error)throw Error(v.error||r.status);return v};const check=await call('check');if(!check.available){alert('GitHub: актуальная версия '+check.current);return}if(!confirm('Установить обновление редактора '+check.latest+' из GitHub? Stage Bridge и проекты сохраняются.'))return;await autoSave();if(typeof readySave0216!=='undefined'&&!readySave0216)throw Error('Сначала сохрани проект.');const saved=await call('install',check.sha256);alert('Установлено '+saved.current+'. Редактор будет перезагружен.');location.reload()}catch(e){alert('GitHub Updates: '+e.message)}finally{update.disabled=false}};$('.global-tools')?.append(update);
})();
