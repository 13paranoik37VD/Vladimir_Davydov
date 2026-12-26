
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
  if(!localDesktop)throw Error('Для связи с Designer открой настольное приложение.');
  const info=await fetch('/bridge/info',{cache:'no-store'}).then(r=>r.json());
  const r=await fetch('/bridge/show/0310',{method:'POST',headers:{'X-D3PB-Token':info.token,'Content-Type':'application/json'},body:JSON.stringify({host:ep.host,port:ep.port,root:ep.root||'',...q})});
  let v=await r.json();if(!r.ok||v.error)throw Error(v.error||r.status);
  for(let i=0;i<8;i++){if(typeof v==='string'){try{v=JSON.parse(v);continue}catch{break}}if(!v||typeof v!=='object'||v.show0310||v.show037||v.show038||v.mesh036)break;const n=v.value??v.returnValue??v.result;if(n===undefined||n===v)break;v=n}
  if(!v||typeof v.status!=='string')throw Error('Unexpected Designer response');
  return v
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
