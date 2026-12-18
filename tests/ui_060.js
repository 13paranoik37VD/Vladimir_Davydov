const assert=require('node:assert/strict'),fs=require('fs'),pw=require('playwright');
(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true});
 const p=await b.newPage({viewport:{width:1366,height:768},serviceWorkers:'block'}),errors=[],ops=[];
 p.setDefaultTimeout(3500);
 try{
 const url='http://127.0.0.1:18767/';
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 p.on('dialog',d=>d.accept());
 await p.addInitScript(()=>window.webkit={messageHandlers:{d3pbNative:{postMessage(m){if(m.kind==='menus')window.groups=m.groups}}}});
 let probes=0;
 await p.route('**/*',r=>{
  const req=r.request();
  if(!req.url().startsWith(url))return r.abort();
  if(req.method()==='POST'&&req.url().endsWith('/show/0310')){
   const op=req.postDataJSON().op;ops.push(op);
   if(['probe','version','smartConnect'].includes(op))return r.fulfill({json:{show0310:true,status:'OK',bridgeVersion:process.env.D3PB_TEST_VERSION||'0.8.0',ready:true,root:'test',stage:[],identity:['Demo',op==='probe'&&++probes>1?'Changed':'DemoStage','uid']}});
   if(!['projectList','projectRead','projectSave','projectDelete','reportSave'].includes(op))return r.abort()
  }else if(req.method()==='POST'&&!req.url().endsWith('/recovery'))return r.abort();
  return r.continue()
 });
 await p.goto(url);await p.waitForTimeout(900);
 console.log(await p.evaluate(()=>[window.groups?.map(g=>g.title),document.querySelector('dialog[open]')?.innerText.slice(0,320)]));
 await p.evaluate(()=>window.d3pbNativeReady051());
 await p.click('#demoHome300');await p.waitForSelector('.home300',{state:'hidden'});
 const hit=(parent,text)=>p.locator(parent).getByRole('button',{name:text,exact:true}).click();
 await hit('#hySub','Проекция');assert(await p.evaluate(()=>document.body.classList.contains('proj024')));
 await hit('#hySub','Объекты');
 await p.screenshot({path:'../release-stage.png'});
 await p.click('#hyPlain');assert.equal(await p.inputValue('#hyAlpha'),'0');
 await p.click('#hyIceView');assert.equal(await p.inputValue('#hyAlpha'),'30');
 await p.locator('#hyAlpha').evaluate(e=>{e.value=50;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))});
 const pixels=await p.evaluate(async()=>{
  const o=obj(),canvas=mediaCanvas(100,50),ctx=canvas.getContext('2d');
  ctx.fillStyle='#ff0000';ctx.fillRect(0,0,50,50);
  const a={id:'mock_png',data:canvas.toDataURL(),name:'mock.png',kind:'image',w:100,h:50};
  const media=project.media;project.media=[a];const el=mediaElement(a);await el.decode();
  const temp={...o,id:'test_surface',pxW:100,pxH:50,mediaId:a.id,mediaFit:'stretch'};
  const pixel=(c,k)=>Array.from(c.getContext('2d').getImageData(Math.floor(c.width*k),Math.floor(c.height*.45),1,1).data);
  const image=calibratedPlaneMedia(temp),feed=objectMedia(temp);
  temp.contentMap=[{assetId:a.id,sx:0,sy:0,sw:100,sh:50,dx:0,dy:0,dw:100,dh:50,rot:0}];
  const mapped=calibratedPlaneMedia(temp);project.media=media;
  return [pixel(image,.25),pixel(image,.75),pixel(feed,.75),pixel(mapped,.25),pixel(mapped,.75)]
 });
 console.log('PNG',pixels);
 assert(pixels[0][0]>215&&pixels[0][1]>90&&pixels[0][1]<130);
 assert.deepEqual(pixels[1],[197,225,237,255]);assert.deepEqual(pixels[2],[0,0,0,255]);assert.deepEqual(pixels.slice(0,2),pixels.slice(3));
 const sample=await p.evaluate(()=>{const c=mediaCanvas(800,400),g=c.getContext('2d');g.fillStyle='orange';g.fillRect(0,0,500,400);return c.toDataURL().split(',')[1]});
 const [picker]=await Promise.all([p.waitForEvent('filechooser'),p.locator('.hyMaterial .wide').click()]);
 await picker.setFiles({name:'Demo.png',mimeType:'image/png',buffer:Buffer.from(sample,'base64')});
 await p.waitForFunction(()=>mediaAssets().some(a=>a.name==='Demo.png'));
 await hit('#hyTop','Контент');await p.waitForSelector('#hyOverview img');await p.screenshot({path:'../release-content.png'});await hit('#hySub','Шкала времени');await hit('#hySub','Слои');await hit('#hyTop','Выходы');
 await p.waitForSelector('.hyServers button');await p.screenshot({path:'../release-feeds.png'});
 await p.locator('.hyServers button').first().click();await p.locator('.hyServers button').first().click();
 await hit('#hySub','Растры выходов');await p.waitForSelector('#raster080');await p.click('#modalCancel');
 await hit('#hySub','Архив Feeds');
 await hit('#hySub','План Feeds');assert.equal(await p.inputValue('#feedMode058'),'plan');assert.equal(await p.inputValue('#mode057'),'feeds');
 await p.click('#virtual0534');await p.click('#all312');await p.waitForTimeout(400);
 console.log(ops);assert(!ops.some(op=>['probe','feed','feed_move'].includes(op)));
 await p.click('#modalCancel');await hit('#hyTop','Калибровка');await p.click('#iceMode090');await p.waitForSelector('#iceSurface0528');await p.click('#iceAssign0528');await p.click('#iceCalc0528');await p.waitForSelector('#iceMap0528');await p.click('#iceMirrorX0532');await p.screenshot({path:'../release-cal.png'});
 assert.match(await p.locator('.calibrationMeta080').innerText(),/Calibration Lock выключен/);
 assert.equal(await p.locator('.calibrationMeta080').getByRole('button',{name:'Стыки · отчёт'}).isVisible(),true);
 const cross=p.getByRole('button',{name:'Закрыть калибровку',exact:true});
 assert.equal(await p.locator('#modal .d3pbClose050').count(),1);
 assert((await cross.boundingBox()).x<(await p.locator('#modalTitle').boundingBox()).x+44);
 await cross.click();
 assert.equal(await p.locator('.projectTools080,.engineering070').count(),0);
 assert.equal(await p.locator('#designerConnection080').count(),1);
 assert.equal(await p.locator('#save + #saveState080').count(),1);
 await p.evaluate(()=>{dirty=true});
 await p.waitForSelector('#saveState080[data-dirty=true]');
 await p.evaluate(()=>{dirty=false});
 await p.waitForSelector('#saveState080[data-dirty=false]');
 const command=await p.evaluate(()=>window.groups.find(g=>g.title==='Инструменты').items.find(i=>i.title==='Проверка проекта').id);
 assert.equal(await p.evaluate(id=>window.d3pbNativeCommand051(id),command),true);
 await p.waitForSelector('#psReport080');
 await p.click('#modalCancel');
 await p.waitForSelector('#modal',{state:'hidden'});
 assert.equal(await p.getByRole('button',{name:/^(Классика|Гибрид|Инструкция)$/}).count(),0);
 assert.deepEqual(await p.evaluate(()=>Array.from(document.querySelector('header').children).filter(e=>e.id==='projectName'||e.id==='save'||e.id==='hySyncButton'||e.textContent==='Проекты').map(e=>e.id||e.textContent)),['projectName','Проекты','save','hySyncButton']);
 assert.equal(await p.evaluate(()=>blank().server.split),true);
 await p.setViewportSize({width:980,height:700});
 await hit('#hyTop','Сцена');
 await p.locator('.leftCreate080 #addPJ').waitFor();
 await p.setViewportSize({width:1366,height:768});
 await hit('header','Синхронизация');await p.screenshot({path:'../release-sync.png'});assert.equal(await p.inputValue('#feedMode058'),'plan');await hit('#modal','Smart Sync');await p.waitForSelector('#psBind080');await p.click('#modalCancel');
 await hit('header','Проекты');await p.click('#saveHome300');
 await p.waitForFunction(()=>document.querySelector('.homeStatus300').innerText.includes('Сохран'));
 const before=await p.evaluate(()=>project.objects.map(o=>o.id));
 await p.fill('#newName300','Second · '+ 'Длинное название проекта '.repeat(3));await p.click('#newHome300');
 await p.waitForSelector('.home300',{state:'hidden'});
 await hit('header','Проекты');
 await p.locator('.projectCard300').filter({hasText:'Ice arena'}).first().waitFor();
 for(const width of [1366,800,620]){
  await p.setViewportSize({width,height:768});
  const layout=await p.evaluate(()=>{
   const sidebar=document.querySelector('.homeActions300'),list=document.querySelector('.projectsList300');
   const a=sidebar.getBoundingClientRect(),b=list.getBoundingClientRect();
   return {separate:a.right<=b.left+1||a.bottom<=b.top+1,buttons:[...sidebar.querySelectorAll('button,input')].every(e=>e.getBoundingClientRect().right<=a.right+1),cards:[...list.querySelectorAll('.projectCard300')].every(e=>e.getBoundingClientRect().right<=b.right+1)}
  });
  assert(layout.separate && layout.buttons && layout.cards,JSON.stringify({width,layout}));
 }
 await p.setViewportSize({width:1366,height:768});
 await p.locator('.projectCard300').filter({hasText:'Ice arena'}).first().click();
 await p.waitForSelector('.home300',{state:'hidden'});
 assert(ops.includes('projectRead'));assert.deepEqual(before,await p.evaluate(()=>project.objects.map(o=>o.id)));
 assert(!ops.some(op=>!['projectList','projectRead','projectSave','projectDelete','reportSave'].includes(op)));

 await hit('header','Проекты');
 const second=p.locator('.projectsList300 > div').filter({hasText:'Second'});
 await second.getByRole('button',{name:'Удалить'}).click();
 await second.waitFor({state:'detached'});
 await p.keyboard.press('Escape');await p.waitForSelector('.home300',{state:'hidden'});
 await hit('header','Проекты');
 assert.equal(await second.count(),0);
 await p.keyboard.press('Escape');await p.waitForSelector('.home300',{state:'hidden'});
 await p.evaluate(()=>{
  const makeClip=(id,start)=>({id,name:id,start,duration:1,targets:[project.objects[0].id],assetId:''});
  ensureShow().timelines=[{id:'one',name:'One',clips:[makeClip('A',1),makeClip('B',4)]},{id:'two',name:'Two',clips:[makeClip('C',2)]}];
  activeTL='one';switchTab('show');
 });
 await p.locator('.tlrow > span').filter({hasText:'A'}).dragTo(p.locator('.tlrow > span').filter({hasText:'B'}));
 const order=()=>p.evaluate(()=>showData().timelines.map(t=>t.clips.map(c=>[c.id,c.start])));
 assert.deepEqual(await order(),[[['B',4],['A',1]],[['C',2]]]);
 await p.evaluate(()=>{undo();renderShow()});
 assert.deepEqual(await order(),[[['A',1],['B',4]],[['C',2]]]);
 await p.evaluate(()=>{redo();renderShow()});
 assert.deepEqual(await order(),[[['B',4],['A',1]],[['C',2]]]);
 assert.equal(await p.evaluate(()=>project.objects[0].hyView.opacity),50);
 await hit('header','Синхронизация');
 await p.locator('.hyRows button').nth(1).click();
 await p.locator('#connect050').evaluate(el=>el.open=true);
 await p.fill('#host310','192.0.2.1');await p.click('#hyReview');
 await p.waitForSelector('#all312');assert.match(await p.innerText('.hySummary'),/DemoStage/);
 await p.click('#all312');await p.waitForFunction(()=>document.querySelector('.hySummary').textContent.includes('изменился'));
 assert.equal(probes,2);assert(!ops.includes('verifyRoot'));await p.click('#modalCancel');
 const ids=await p.evaluate(()=>{const a=project.objects.map(o=>o.id);setProject(loadProject(JSON.stringify(snapshot0214(project))));return [a,project.objects.map(o=>o.id)]});
 assert(ids[0].length);assert.deepEqual(...ids);assert.deepEqual(errors,[]);console.log('Editor UI OK',ids[0].length)
 }catch(e){console.log(await p.evaluate(()=>document.body.innerText.slice(-600)));throw e}finally{await b.close()}
})()
