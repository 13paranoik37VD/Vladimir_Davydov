const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = fs.readFileSync('D3_Project_Builder.html','utf8');
const bundle = fs.readFileSync('updates/show0310.js','utf8');
const cal = fs.readFileSync('updates/universal_calibration_090.js','utf8');
const between = (s,a,b) => s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const api = new Function([
 between(base,'const rad=','const V='),
 between(base,'function dimensions(','function cameraBasis('),
 between(base,'function projectorBasis(','function projectorRays('),
 base.split('\n').find(s=>s.startsWith('function coverageContains(')),
 between(bundle,'function rayHit0515(','function createFacePJ0515('),
 between(cal,'function calTriangles090(','function readCal090('),
 'return {calTriangles090,calRayMesh090,calVisibility090,pointOnMesh090,calAutoPoints090,calSeams090,world};'
].join('\n'))();
const vertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const cube={type:'model',vertices,faces:[[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[0,1,5,4],[3,2,6,7]].map(f=>f.map(i=>[i,-1])),pos:[3,2,0],rot:[0,25,0],scale:1.5};
const pj=(id,xyz,target)=>({id,pos:api.world(target,xyz),aim:target.pos,throw:.65,pxW:1920,pxH:1080,shiftX:0,shiftY:0});
const a=pj('a',[0,0,8],cube),b=pj('b',[2,0,8],cube),tri=api.calTriangles090(cube),rays=api.calRayMesh090(cube,tri);
assert.deepEqual(api.calVisibility090(cube,[0,0,1],[a,b],rays),['a','b']);
assert.deepEqual(api.calVisibility090(cube,[0,0,-1],[a,b],rays),[]);
const shapes=[cube,{type:'surface',width:3,height:2,pos:[0,0,0],rot:[0,15,0]}, {type:'ring',cols:12,rows:4,cabW:500,cabH:500,pos:[0,0,0],rot:[0,0,0]}];
for(const target of shapes){
 const triangle=api.calTriangles090(target),p=pj('a',[0,1,8],target),q=pj('b',[2,1,8],target);
 const points=api.calAutoPoints090(target,[p,q],triangle);
 assert(points.filter(t=>t.kind==='P'&&t.projectors.includes('a')).length>=4,target.type);
 assert(points.every(t=>api.pointOnMesh090(t.xyz,triangle)));
 assert(points.some(t=>t.projectors.length===2));
 assert(!api.pointOnMesh090([900,900,900],triangle));
}
const plan={projectors:['a','b'],points:[{id:'p',kind:'P'},{id:'c',kind:'C'}],measurements:{c:{a:[0,0,0],b:[0,.01,0]}}};
const visibility=new Map([['p',['a','b']],['c',['a','b']]]);
assert.equal(api.calSeams090(plan,visibility)[0].pass,true);
plan.measurements.c.b=[0,.03,0];assert.equal(api.calSeams090(plan,visibility)[0].pass,false);
delete plan.measurements.c.b;assert.equal(api.calSeams090(plan,visibility)[0].pass,false);
console.log('Universal cube, plane, ring geometry, self-occlusion, shared points and independent seam measurements OK');
const folded={...cube,vertices:[[-2,-1,0],[0,-1,.6],[2,-1,0],[-2,1,0],[0,1,.6],[2,1,0]],faces:[[0,1,4,3],[1,2,5,4]].map(f=>f.map(i=>[i,-1]))};
for(const model of [folded,cube,shapes[1]]){
 const mesh=api.calTriangles090(model), cams=[pj('a',[0,0,9],model),pj('b',[1,0,9],model)];
 const points=api.calAutoPoints090(model,cams,mesh,6);
 assert.equal(points.filter(p=>p.kind==='P').length,6);
 assert.equal(points.filter(p=>p.kind==='C').length,1);
 assert.deepEqual(api.calAutoPoints090(model,cams,mesh,6,points),[]);
 for(const p of points){
  assert(api.pointOnMesh090(p.xyz,mesh));
  for(const q of points)if(q!==p)assert(Math.hypot(...p.xyz.map((x,i)=>x-q.xyz[i]))>.08);
 }
}
// A 20 mm overlap in a 30 m wall falls between samples of a regular mesh grid.
const wall={type:'surface',width:30,height:8,pos:[0,0,0],rot:[0,0,0]};
const pair=[-4.99,4.99].map((x,i)=>({...pj(String(i),[x,0,10],wall),aim:[x,0,0],throw:1}));
const seam=api.calAutoPoints090(wall,pair,api.calTriangles090(wall));
assert(seam.some(p=>p.kind==='P'&&p.projectors.length===2));
assert(seam.some(p=>p.kind==='C'&&p.projectors.length===2));
for(const p of seam.filter(p=>p.projectors.length===2))assert(Math.abs(p.xyz[0])<=.010001);
const dense=Array.from({length:501},()=>[[40,0,0],[41,0,0],[40,1,0]]);
dense[499]=[[-4,-2,0],[4,-2,0],[0,2,0]];
assert(api.calAutoPoints090(wall,[pj('front',[0,0,10],wall)],dense).length>=4);
assert.deepEqual(api.calVisibility090(wall,[0,0,-1],[pj('front',[0,0,10],wall)],api.calRayMesh090(wall,dense)),[]);
