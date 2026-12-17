const assert=require('node:assert/strict'),fs=require('node:fs');
const js=fs.readFileSync('updates/show0310.js','utf8');
const {route,allocate,csv}=new Function(js.slice(js.indexOf(' function feedRoutes0534'),js.indexOf('function open0310('))+js.slice(js.indexOf(' function iceFeedAllocation0532'),js.indexOf(' function iceMapPrefs0532'))+';return {route:feedRoutes0534,allocate:iceFeedAllocation0532,csv:feedCSV0534}')();
const machines=Array.from({length:4},(_,i)=>({name:'M'+i,uid:'u'+i,feed:{uid:'f'+i,path:'feed'+i,heads:Array.from({length:5},(_,head)=>({head,resolution:[1920,1080]}))}}));
const inv={machines,identity:['demo','stage','uid']},cfg={count:4,outputs:4,width:3840,height:2160};
const pj=Array.from({length:14},(_,i)=>({id:'p'+i,name:'PJ'+i,pxW:1920,pxH:1080}));
const led={id:'led',out:0},a=allocate(cfg,pj,[led],'ice');
assert.deepEqual(a.keep,[led]);assert.equal(new Set(a.assignments.map(x=>x.out)).size,14);
assert.equal(allocate(cfg,pj.slice(0,12),[led],'ice').assignments.length,12);
const plan={serverCount:4,outputsPerServer:4,tiles:a.assignments.map(x=>({...x,headSize:[x.w,x.h]})),problems:[]};
const run=(map='',names='u0;u1;u2;u3')=>route(inv,plan,names,map,false);
const g=run('1.2=1;1.1=2');
assert.equal(g[0].tiles[0].head,1);assert.deepEqual(run('1.2=1;1.1=2'),g);
assert.throws(()=>run('1.2=0'));assert.throws(()=>run('1.2=3'));assert.throws(()=>run('1.2=4'));assert.throws(()=>run('1.2=32'));
assert.throws(()=>run('','u1;u1;u2;u3'));
assert.throws(()=>run('','M0;M1;M2;unknown'));
machines[0].feed.heads[2].resolution=[1280,720];assert.throws(()=>run());
machines[0].feed.heads[2].resolution=[1920,1080];
assert.match(csv(g),/PJ0/);assert.match(csv(g),/1920x1080/);
const mixed=[pj[0],{...pj[1],pxW:3840,pxH:2160}];
const m=allocate({...cfg,rasters:{0:[3840,2160],1:[1920,1080]},count:1,outputs:2},mixed,[],'ice');
assert.deepEqual(m.assignments.map(x=>x.out),[1,0]);
assert.throws(()=>allocate({...cfg,count:1,outputs:1,rasters:{0:[1280,720]}},[pj[0]],[],'ice'));
console.log('Feeds 0534 routing, LED, raster, CSV OK')
const binding=new Function(js.slice(js.indexOf(' function feedBinding0534'),js.indexOf(' function feedRasters0534'))+';return feedBinding0534')();
assert.notEqual(binding(inv,g),binding({...inv,identity:['demo','stage','changed']},g));
async function exercise(failure){
 for(const m of machines)m.physical={outputs:m.feed.heads.filter(h=>h.head>0).map(h=>({...h,name:'Output '+h.head}))};
 const calls=[],logs=[],values={feeds050:true,feedMode058:'machines',feedUnits050:'pixels',sync050:true};
 const send=async(p,q)=>{
  if(q.op==='inventory058')return {...inv,status:'OK'};
  calls.push((q.preview?'preview':'apply')+q.machineUid);
  if(q.preview)return failure==='conflict'&&q.machineUid==='u1'?{status:'ERROR'}:{status:'FEED_PREVIEW',stamp:'abc',missingHeads:[],diff:q.tiles.map(t=>({source:t.name,action:failure==='unchanged'||calls.includes('apply'+q.machineUid)?'unchanged':'create',head:t.head,dst:[0,0,t.w,t.h]}))};
  assert.equal(q.previewStamp,'abc');
  return {status:failure==='partial'&&q.machineUid==='u1'?'ERROR':'APPLIED',created:q.tiles.length,reused:0,updated:0}
 };
 const feedError0534=new Function(js.slice(js.indexOf(' function feedError0534'),js.indexOf(' function feedState0534'))+';return feedError0534')();
 assert.match(feedError0534({serverResponse:{status:{message:'Traceback\nValueError: Configure missing head 0\n.'}}}),/Отсутствует head 0/);
 let refreshed=false;
 const env={feedError0534,inventoryCache0534:null,renderBoard0534(){refreshed=true},assertOpen(){},feedPlan050:()=>plan,out:x=>logs.push(x),$:id=>({value:values[id.slice(1)],checked:values[id.slice(1)]}),send,sameIdentity:()=>true,routes0534:()=>g,pref058:{binding0534:failure==='stale'?'old':binding(inv,g)},feedBinding0534:binding,confirm:msg=>{assert.match(msg,/Output/);return failure!=='cancel'},saveReportDisk:async()=>{calls.push('backup');return {path:'mock'}}};
 const build=new Function(...Object.keys(env),js.slice(js.indexOf(' async function buildFeeds050'),js.indexOf(' async function syncTargets058'))+';return buildFeeds050')(...Object.values(env));
 const task=build({},inv);
 if(['partial','conflict','stale'].includes(failure))await assert.rejects(task);else await task;
 const preview=machines.map(m=>'preview'+m.uid),apply=machines.map(m=>'apply'+m.uid);
 assert.deepEqual(calls,failure==='stale'?[]:['conflict','cancel','unchanged'].includes(failure)?preview:[...preview,'backup',...apply.slice(0,failure==='partial'?2:4),...(failure==='success'?preview:[])]);
 assert.equal(refreshed,failure!=='stale');
 if(failure==='partial'){
  const last=logs.at(-1);assert.deepEqual(last.applied,['M0']);assert.equal(last.verify,'M1');assert.deepEqual(last.notStarted,['M2','M3'])
 }
}
Promise.all(['stale','conflict','cancel','unchanged','partial','success'].map(exercise)).then(()=>console.log('Preview, backup, stop, scene binding OK')).catch(e=>{console.error(e);process.exitCode=1});
machines[0].feed.rects=[{head:1}];
assert.match(csv(g),/Занято/);
assert.match(csv(g),/Свободно/);
machines[0].feed.rects=[];
