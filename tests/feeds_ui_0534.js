// Node + Playwright + Chrome on Mac. All HTTP requests intercepted in memory.
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require('playwright');
(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1366,height:768},serviceWorkers:'block'}),errors=[];
 p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message));
 const setup=`window.testOpen=()=>{
  project=blank();project.projectId300='mock534';project.name='Demo 534';
  Object.assign(project.server,{count:4,outputs:4,width:1920,height:1080,split:false});
  project.objects=Array.from({length:14},(_,i)=>make('projector','PJ'+(i+1),{pxW:1920,pxH:1080}));
  project.objects.push(make('led','LED',{cols:2,rows:2}));
  project.feedLayout=project.objects.map((o,i)=>newTile(o,0,0,...resolution(o),i));open0310()
 };function open0310(`;
 const js=fs.readFileSync('updates/show0310.js','utf8').replace('function open0310(',()=>setup);
 const html=fs.readFileSync('/Applications/D3 Project Builder.app/Contents/Resources/D3_Project_Builder.html','utf8').replace(/\/\/ D3PB_SHOW_0310_BEGIN\n[\s\S]*?\/\/ D3PB_SHOW_0310_END/,()=> '// D3PB_SHOW_0310_BEGIN\n'+js+'\n// D3PB_SHOW_0310_END');
 const machines=Array.from({length:4},(_,i)=>({name:'Server'+i,role:'solo',uid:'m'+i,feed:{path:'feed'+i,uid:'f'+i,heads:Array.from({length:5},(_,head)=>({head,name:'Out'+head,resolution:[1920,1080]})),rects:i?[]:[{head:1}]}}));
 for(const m of machines)m.physical={status:'confirmed',outputs:m.feed.heads.slice(1).map(h=>({...h,name:'Output '+h.head}))};
 let stage='stage';
 const ops=[];
 p.on('request',req=>{if(req.method()==='POST')ops.push(req.postDataJSON().op)});
 await p.route('**/*',r=>{
  const req=r.request();
  if(req.url()==='http://localhost/')return r.fulfill({contentType:'text/html',body:html});
  const data=req.method()==='POST'?req.postDataJSON():{};
  const reply={show0310:true,status:'OK',identity:['demo',stage,'uid'],machines,stage:[]};
  if(data.op==='feedUndo0534')Object.assign(reply,data.preview?{status:'UNDO_READY',batch:'offline',feeds:['example']}:{status:data.confirmUndo&&data.batch==='offline'?'RESTORED':'ERROR'});
  return r.fulfill({json:reply})
 });
 await p.goto('http://localhost/');p.on('dialog',d=>d.accept());
 await p.waitForTimeout(1200);
 async function open(read=true){
  await p.evaluate(()=>{if(document.querySelector('#modal').open)document.querySelector('#modal').close();window.testOpen()});
  await p.click('#panel0534>summary');if(!read)return;await p.click('#feedInventory058');
  await p.waitForFunction(()=>document.querySelector('#inventory0534').textContent.includes('Server0'))
 }
 await p.evaluate(()=>localStorage.setItem('d3pb-build058:mock534',JSON.stringify({feedMode058:'machines',headMap0534:'1.1=0'})));
 await open(false);
 ops.length=0;
 await p.locator('.hyRows button').filter({hasText:'Только выходы'}).click();
 await p.click('#all312');
 await p.waitForFunction(()=>document.querySelector('#result310').textContent.includes('PLAN_ONLY'));
 const local=p.waitForEvent('download');await p.click('#feedCSV0534');
 assert.match(fs.readFileSync(await (await local).path(),'utf8'),/Виртуальный план/);
 assert.deepEqual(ops.filter(op=>op!=='reportSave'),[]);
 assert.equal(await p.locator('#feedMode058 option[value=machines]').isDisabled(),true);
 await open();
 assert.equal(await p.inputValue('#feedMode058'),'plan');
 assert.equal(await p.inputValue('#headMap0534'),'');
 await p.click('#feedSuggest0532');
 assert.equal(await p.inputValue('#feedMode058'),'plan');
 await p.waitForFunction(()=>document.querySelector('#feedMap058').value.includes('m3'));
 const summary=()=>p.locator('#summary0534').innerText();
 console.log(await summary());
 assert.equal(await p.locator('#board0534 tbody tr').count(),16);
 assert.match(await summary(),/15 из 16/);
 assert.match(await p.locator('#board0534').innerText(),/Занято/);
 await p.selectOption('[data-machine="1"]','0');assert.match(await summary(),/Проверь Machine/);
 await p.selectOption('[data-machine="1"]','1');
 await p.selectOption('[data-head="0,0"]','2');
 assert.equal(await p.inputValue('[data-head="0,1"]'),'1');
 await p.click('#feedBind0534');
 await p.waitForFunction(()=>document.querySelector('#summary0534').textContent.includes('подтверждена'));
 assert.equal(await p.inputValue('#feedMode058'),'plan');
 assert.equal(await p.locator('[data-head] option').evaluateAll(xs=>xs.some(x=>x.value==='0')),false);
 await p.selectOption('#feedMode058','machines');
 await open();assert.match(await summary(),/подтверждена/);
 assert.equal(await p.inputValue('#feedMode058'),'plan');
 assert.equal(await p.inputValue('[data-head="0,1"]'),'1');
 const dl=p.waitForEvent('download');await p.click('#feedCSV0534');
 const csv=fs.readFileSync(await (await dl).path(),'utf8');assert.equal(csv.trim().split('\n').length,16);assert.match(csv,/LED/);
 stage='other';await open();assert.match(await summary(),/Черновик/);
 machines[1].feed.heads[1].resolution=[800,600];await open();assert.match(await summary(),/растр/);
 machines[1].feed.heads[1].resolution=[1920,1080];machines[1].feed.heads[1].name='GUI';
 await open();assert.match(await summary(),/GUI/);
 assert.equal(await p.locator('#feedMode058 option[value=machines]').isDisabled(),true);
 machines[1].feed.heads=machines[1].feed.heads.slice(0,1);await open();
 assert.equal(await p.locator('#feedMode058 option[value=machines]').isDisabled(),true);
 machines[1].feed.heads=[];await open();assert.match(await summary(),/отсутствует/);
 ops.length=0;
 await p.click('#undo0534');
 await p.waitForFunction(()=>document.querySelector('#undoStatus0534').textContent.includes('восстановлены'));
 assert.deepEqual(ops.filter(x=>x!=='reportSave'),['probe','feedUndo0534','feedUndo0534']);
 assert.deepEqual(errors,[]);console.log('Offline Chrome: mixed plan, duplicate, swap, reopen, CSV, scene, raster, missing heads OK')
 }finally{await b.close()}
})()
