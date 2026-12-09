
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
