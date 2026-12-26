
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
