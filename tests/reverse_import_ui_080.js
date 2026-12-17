const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1366,height:768},serviceWorkers:'block'}),errors=[];
 const js=fs.readFileSync('updates/show0310.js','utf8');
 const html=fs.readFileSync('D3_Project_Builder.html','utf8').replace('initialize().catch(e=>',()=>js+'\ninitialize().catch(e=>');
 await p.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({contentType:'text/html',body:html}):r.abort());
 p.on('pageerror',e=>errors.push(e.message));await p.goto('http://localhost/');
 await p.waitForSelector('.home300[open]');
 assert(await p.locator('.homeActions300 button').filter({hasText:'Импорт из Designer'}).count());
 const saved=await p.evaluate(()=>{
  document.querySelector('.home300').close();const source={uid:'led',path:'objects/led.apx',name:'LED',kind:'led',resolution:[1920,1080],mesh:{topology:'INDEX_TRIPLES',triangleCount:1,vertices:[{world:[0,0,0],uv:[0,0]},{world:[2,0,0],uv:[1,0]},{world:[0,1,0],uv:[0,1]}],faces:[[0,1,2]]}};
  // Import module is closure-private; use the actual dialog with mock network in a separate acceptance test.
  // Verify persistence of the public project contract through real loadProject.
  const snapshot={schema:2,scope:'technical-read-only',identity:['fixture','stage','uid'],status:'OK',stage:[source],mappings:[],machines:[],errors:[],limitations:[],activeFeed:null};
  const q=blank();q.name='Imported';q.objects=[make('model','LED',{vertices:source.mesh.vertices.map(v=>v.world),uvs:source.mesh.vertices.map(v=>v.uv),faces:[[[0,0],[1,1],[2,2]]],mapped:true,hasUV:true,exportRole0517:'led',pxW:1920,pxH:1080})];q.feedLayout=[];q.technicalImport080={schema:1,snapshot,units:'unknown',links:[{uid:'led',id:q.objects[0].id,path:source.path,kind:'led'}],mappings:[],routes:[],issues:[]};q.feedRaster080='';
  const r=loadProject(JSON.stringify(q));setProject(r);return JSON.stringify(snapshot0214(r))
 });
 await p.locator('header').getByRole('button',{name:'Проекты',exact:true}).click();
 await p.locator('.homeActions300').getByRole('button',{name:'Данные импорта',exact:true}).click();
 await p.waitForSelector('#nativeSnapshot080');await p.click('#modalCancel');
 const state=await p.evaluate(raw=>{const r=loadProject(raw);setProject(r);return [r.objects.length,r.objects[0].exportRole0517,r.technicalImport080.snapshot.stage[0].uid,r.feedLayout.length,r.media.length,r.projectId300]},saved);
 assert.deepEqual(state.slice(0,5),[1,'led','led',0,0]);assert(state[5]);
 assert.deepEqual(errors,[]);console.log('Reverse import real editor persistence and UI OK (Chromium, offline)');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
