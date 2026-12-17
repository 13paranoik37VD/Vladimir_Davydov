const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('updates/production_sync_080.js','utf8'),bundle=fs.readFileSync('updates/show0310.js','utf8');
assert(bundle.includes(src.trim()));
const eng=fs.readFileSync('updates/engineering_070.js','utf8').split(' function openTechnicalSnapshot070')[0];
const imp=fs.readFileSync('updates/reverse_import_080.js','utf8').split(' function technicalSnapshotData080')[0];
const f=new Function(eng+imp+src.split(' function openProductionSync080')[0]+`
function stageKind0517(o){return o.type==='projector'?'projector':o.type==='surface'?'surface':'led'}
function resolution(o){return o.resolution}
function pjTargets058(o){return []}
function iceError0528(){return {seams:[],passed:0,failed:0,toleranceMm:20}}
return {smartDiff080,confirmSmartLink080,assertSmartBindings080,productionReport080,productionLive080}
`)();
const id=['Test','Stage','uid'],local={name:'Test',objects:[{id:'p',name:'P',type:'projector',resolution:[1920,1080],pos:[0,1,1],aim:[0,0,0],throw:1.5,roll:0,shiftX:0,shiftY:0}],media:[]};
const remote={uid:'r',path:'objects/p.apx',name:'P',kind:'projector',calibrationProtected:false,screens:[],resolution:[1920,1080],position:[0,1,1],aim:[0,0,0],rotation:[0,0,0],throw:1.5,shift:[0,0]};
const snapshot={identity:id,status:'OK',stage:[remote],mappings:[],machines:[],errors:[],limitations:[]};
assert.equal(f.smartDiff080(local,snapshot)[0].state,'VERIFY');
assert.equal(f.smartDiff080(local,{...snapshot,stage:[]})[0].state,'CREATE');
assert.throws(()=>f.confirmSmartLink080(local,{...snapshot,stage:[remote,{...remote,uid:'other'}]},'p','r'));
local.smartSync080=f.confirmSmartLink080(local,snapshot,'p','r');
assert.equal(f.smartDiff080(local,snapshot)[0].state,'UNCHANGED');
assert.equal(f.smartDiff080(local,{...snapshot,stage:[{...remote,position:[0,2,1]}]})[0].state,'UPDATE');
assert.equal(f.smartDiff080(local,{...snapshot,stage:[{...remote,calibrationProtected:true}]})[0].state,'PROTECTED');
const wrong={...snapshot,stage:[{...remote,uid:'new'}]};
assert.equal(f.smartDiff080(local,wrong)[0].state,'CONFLICT');
assert.throws(()=>f.assertSmartBindings080(local,wrong,true));
assert.throws(()=>f.assertSmartBindings080(local,{...snapshot,identity:['Other','Stage','uid']},true));
assert.doesNotThrow(()=>f.assertSmartBindings080(local,snapshot,true));
const pack={outs:[],unplaced:[],warnings:[]},tls=[{name:'T',clips:[{name:'C',assetId:'missing',targets:['bad'],start:0,duration:1}]}];
const a=f.productionReport080(local,pack,tls);assert.equal(a.blocked,2);assert(a.unknown>0);
const b=f.productionReport080(local,pack,[],{snapshot});assert(b.rows.some(r=>r.area==='QuickCal'&&r.status==='UNKNOWN'));assert(b.rows.some(r=>r.source==='physical'&&r.status==='UNKNOWN'));
const rect={uid:'f1',head:1,sourceUid:'r',sourcePath:remote.path,rect:[0,0,1920,1080],rotation:0};
const m={uid:'m',name:'M',feed:{uid:'f',heads:[{head:1,resolution:[1920,1080]}],rects:[rect,{...rect,uid:'f2'}]}};
assert(f.productionReport080(local,pack,[],{snapshot:{...snapshot,machines:[m]}}).rows.some(r=>r.status==='BLOCK'&&r.message.includes('пересечение')));
(async()=>{const calls=[];const s=await f.productionLive080(async q=>{calls.push(q.op);if(q.op==='technicalRead080')return snapshot;if(q.op==='feedInventory0534')return {status:'OK',identity:id,machines:[]};if(q.op==='probe')return {status:'OK',identity:id};if(q.op==='inventory050')return {status:'OK',identity:id,tracks:[]};throw Error('API unavailable')},local);assert.equal(s.audit,null);assert.deepEqual(calls,['feedInventory0534','technicalRead080','feedInventory0534','inventory050','iceAudit0528','probe']);console.log('Smart Sync / Production Check 080 tests passed')})().catch(e=>{console.error(e);process.exitCode=1});
const changedType={...local,objects:[{...local.objects[0],type:'surface'}]};
assert.equal(f.smartDiff080(changedType,snapshot)[0].state,'CONFLICT');
assert.throws(()=>f.assertSmartBindings080(changedType,snapshot,true),/Smart Sync/);
const changedRaster={...local,objects:[{...local.objects[0],resolution:[1280,720]}]};
assert.equal(f.smartDiff080(changedRaster,snapshot)[0].state,'CONFLICT');
assert.throws(()=>f.assertSmartBindings080(changedRaster,snapshot,true),/Smart Sync/);
