const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1366,height:768},serviceWorkers:'block'}),errors=[],questions=[];
 const html=fs.readFileSync('/Applications/D3 Project Builder.app/Contents/Resources/D3_Project_Builder.html','utf8').replace(/\/\/ D3PB_SHOW_0310_BEGIN\n[\s\S]*?\/\/ D3PB_SHOW_0310_END/,()=> '// D3PB_SHOW_0310_BEGIN\n'+fs.readFileSync('updates/show0310.js','utf8')+'\n// D3PB_SHOW_0310_END');
 await p.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({contentType:'text/html',body:html}):r.abort());
 p.on('pageerror',e=>errors.push(e.message));let accept=true;
 p.on('dialog',d=>{questions.push(d.message());return accept?d.accept():d.dismiss()});
 p.setDefaultTimeout(4500);await p.goto('http://localhost/');await p.waitForSelector('.home300[open]');
 const raw=process.env.SURFACE_FIXTURE?fs.readFileSync(process.env.SURFACE_FIXTURE,'utf8'):null;
 await p.evaluate(raw=>{
 document.querySelector('.home300').close();const q=raw?loadProject(raw):demo();if(!raw)q.objects[0].name='SURFACE_01';
 setProject(q);selected=project.target;switchTab('stage')
 },raw);
 const state=()=>p.evaluate(()=>{let o=project.objects.find(t=>t.id===project.target);return {id:o.id,type:o.type,pos:o.pos,rot:o.rot,raster:resolution(o),targets:project.objects.filter(o=>o.type==='projector').map(o=>o.targetIds058??[project.target]),media:o.mediaId,faces:o.faces?.length,points:project.ice0528?.result.points.length}});
 const before=await state();
 await p.locator('#hyTop button').last().click();await p.click('#iceMode090');await p.click('#iceSave0528');
 console.log(await p.innerText('#iceStatus0528'),questions.length);
 const after=await state();assert.equal(after.type,'model');assert(after.points>0&&after.faces>0);
 for(const k of ['id','pos','rot','raster','targets','media'])assert.deepEqual(after[k],before[k]);
 assert(questions.some(s=>s.includes('Screen2')));
 console.log('Verified',after.targets.length,'projectors',after.faces,'faces',after.points,'P');
 await p.locator('.hySteps button').first().click();
 const confirmed=questions.length;await p.click('#iceSave0528');
 assert.equal(questions.length,confirmed);assert.match(await p.innerText('#iceStatus0528'),/уже сохранён/);
 const saved=await p.evaluate(()=>JSON.stringify(snapshot0214(project)));
 await p.click('#modalCancel');await p.evaluate(raw=>setProject(loadProject(raw)),saved);assert.deepEqual(await state(),after);
 if(process.env.SURFACE_EXPORT){
  const copy=JSON.parse(saved);copy.name='SURFACE_01 Screen2';copy.projectId300=require('node:crypto').randomUUID();
  fs.writeFileSync(process.env.SURFACE_EXPORT,JSON.stringify(copy),{flag:'wx'});
  await p.locator('#hyTop button').last().click();await p.click('#iceMode090');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#iceObj0528')]);await dl.saveAs(process.env.SURFACE_EXPORT+'.obj');await p.click('#modalCancel')
 }
 await p.evaluate(()=>{project.ice0528.locked=true});
 await p.locator('#hyTop button').last().click();await p.click('#iceMode090');await p.locator('.hySteps button').first().click();
 const count=questions.length;await p.click('#iceSave0528');assert.equal(questions.length,count);
 assert.match(await p.innerText('#iceStatus0528'),/защищён/);await p.click('#modalCancel');
 await p.evaluate(()=>{const q=demo();for(const o of q.objects)if(o.type==='projector')o.targetIds058=[q.target];setProject(q);selected=project.target;switchTab('stage')});
 accept=false;await p.locator('#hyTop button').last().click();await p.click('#iceMode090');await p.click('#iceSave0528');
 assert.equal((await state()).type,'surface');assert(questions.length>count);
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})()
