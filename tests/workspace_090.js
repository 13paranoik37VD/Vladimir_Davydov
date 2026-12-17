const assert=require('node:assert/strict');
const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:1366,height:850}});
 page.setDefaultTimeout(7500);
 const url='http://127.0.0.1:18767/',identity=['Test','objects/stage/stage.apx','1'];
 const pj={name:'pj_01',uid:'11',path:'objects/projector/pj_01.apx',kind:'projector',resolution:[800,600]};
 const surface={name:'wall',uid:'12',path:'objects/screen2/wall.apx',kind:'surface',resolution:[800,600]};
 const heads=[{head:0,name:'GUI',resolution:[1920,1080]},{head:1,name:'',resolution:[800,600]}];
 const machine={name:'Fixture',uid:'13',role:'Solo',physical:{status:'confirmed',outputs:[{head:1,name:'Output 1',resolution:[800,600]}]},
  feed:{uid:'14',path:'objects/feedscene/test.apx',heads,rects:[]}};
 const requests=[],errors=[];
 let reset=false;
 try{
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('dialog',d=>{
   assert.notEqual(d.type(),'prompt');return d.accept()
  });
  await page.route('**/*',async route=>{
   const r=route.request();
   if(!r.url().startsWith(url))return route.abort();
   if(r.method()!=='POST'||!r.url().endsWith('/show/0310'))return route.continue();
   const q=r.postDataJSON();requests.push(q);
   const answer=x=>route.fulfill({json:{value:{show0310:true,identity,...x}}});
   switch(q.op){
   case 'probe':return answer({status:'OK',stage:[pj,surface]});
   case 'inventory058':return answer({status:'OK',machines:[machine],activeFeed:machine.feed});
   case 'feed058':
    assert.equal(q.deviceCheck,true);assert.equal(q.tiles[0].head,1);
    assert.deepEqual(q.tiles[0].dst,[0,0,800,600]);
    if(q.preview)return answer({status:'FEED_PREVIEW',stamp:'a'.repeat(64),missingHeads:[],diff:[
     {action:machine.feed.rects.length?'unchanged':'create',head:1,dst:q.tiles[0].dst,source:'pj_01'}
    ]});
    assert.equal(q.externalVerified,true);
    if(reset)assert.equal(machine.feed.rects.length,1);
    const created=machine.feed.rects.length?0:1;
    machine.feed.rects=[{head:1}];
    return answer({status:'APPLIED',created,updated:0,reused:1-created});
   case 'calRefs090':
    assert.equal(q.surface.uid,surface.uid);assert.equal(q.projectors[0].uid,pj.uid);
    return answer(q.stamp?{status:'APPLIED',references:q.points.map(p=>({name:p.name,uid:'32'}))}:
     {status:'REFS_PREVIEW',stamp:'b'.repeat(64),create:q.points.map(p=>p.name),existing:[]});
   case 'calCursor090':
    assert.equal(q.projector.uid,pj.uid);assert.deepEqual(q.identity,identity);
    if(q.action==='start')assert.equal(q.confirm,true);
    else assert.equal(q.texture,'test-cursor');
    return answer(q.action==='stop'?{status:'CURSOR_STOPPED'}:{status:'CURSOR_VISIBLE',texture:'test-cursor',pixel:q.pixel,head:1});
   case 'calEditor090':
    assert.equal(q.projector.uid,pj.uid);assert.equal(q.confirm,true);
    return answer({status:'EDITOR_REQUESTED',open:q.open,projector:pj.uid});
   case 'iceAudit0528':{
    const point=requests.findLast(q=>q.op==='calRefs090').points[0];
    return answer({status:'OK',references:[{uid:'32',name:point.name,parent:surface.uid,world:point.world}],
     projectors:[{uid:pj.uid,method:'QuickCal',points:[{uid:'32',poses:1,pixel:[405,201]}]}]})
   }
   case 'calLineup090':
    assert.deepEqual(q.pixel,[400,200]);assert.equal(q.confirm,true);
    return answer({status:'LINEUP_CONFIRMED',projector:{uid:pj.uid,method:'QuickCal'},reference:{uid:'32'},pixel:q.pixel});
   default:return route.continue()
   }
  });
  await page.goto(url);await page.click('#demoHome300');
  await page.evaluate(()=>{
   const p=blank();p.name='Workspace 090 fixture';
   const pj=make('projector','PJ_01',{id:'pj',pxW:800,pxH:600});
   const wall=make('surface','wall',{id:'wall',width:4,height:3,pxW:800,pxH:600,rot:[0,0,0]});
   const cube=make('model','cube',{id:'cube',vertices:[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]],faces:[
    [0,1,2],[0,2,3],[7,6,5],[7,5,4],[0,4,5],[0,5,1],[2,6,7],[2,7,3],[3,7,4],[3,4,0],[1,5,6],[1,6,2]
   ].map(f=>f.map(i=>[i,-1])),uvs:[],hasUV:true,exportRole0517:'surface'});
   p.objects=[wall,pj,cube];p.target=wall.id;
   Object.assign(p.server,{count:1,outputs:1,width:800,height:600});
   p.feedLayout=[newTile(pj,0,0,800,600,0,0,0)];setProject(p);switchTab('feed')
  });
  const svg=page.locator('svg[data-output="0"]'), slider=page.getByRole('slider',{name:'Масштаб карты выходов'});
  const renderBefore=await svg.boundingBox();
  assert(renderBefore.width<=300&&Math.abs(renderBefore.width/renderBefore.height-4/3)<.03,JSON.stringify(renderBefore));
  const before=await page.evaluate(()=>JSON.stringify(sourceTiles()));
  await slider.fill('150');
  const renderAfter=await svg.boundingBox();
  assert(renderAfter.width>renderBefore.width&&Math.abs(renderAfter.width/renderAfter.height-4/3)<.03);
  assert.equal(await page.evaluate(()=>JSON.stringify(sourceTiles())),before);
  assert.equal(await svg.getAttribute('viewBox'),'0 0 800 600');
  await page.getByRole('button',{name:'Перенести Feeds',exact:true}).click();
  await page.locator('#connect050').evaluate(e=>e.open=true);
  await page.fill('#host310','192.0.2.1');await page.click('#hyReview');
  await page.waitForSelector('#all312:visible');
  await page.click('#all312');
  await page.waitForFunction(()=>document.querySelector('.hyFlow .now')?.textContent.includes('Результат'));
  assert(requests.some(q=>q.op==='feed058'&&!q.preview));
  assert.equal(requests.filter(q=>q.op==='virtualFeed080').length,0);
  reset=true;await page.click('#hyBack');
  await page.click('#hyReview');await page.click('#all312');
  await page.waitForFunction(()=>document.querySelector('.hyFlow .now')?.textContent.includes('Результат'));
  assert.equal(requests.filter(q=>q.op==='feed058'&&!q.preview).length,1);
  assert.match(await page.innerText('.hySummary'),/уже подтвердил назначения/);
  await page.click('#hyBack');
  await page.click('#feedInventory058');
  await page.waitForFunction(()=>!document.querySelector('#feedInventory058').disabled&&document.querySelector('[data-machine]').options.length===2);
  await page.selectOption('[data-machine="0"]','0');
  assert.equal(await page.inputValue('#feedMap058'),'13');
  await page.click('#feedBind0534');
  await page.waitForFunction(()=>!document.querySelector('#feedBind0534').disabled);
  assert.equal(await page.locator('#feedMode058 option[value=machines]').isDisabled(),false,await page.innerText('#summary0534'));
  await page.selectOption('#feedMode058','machines');
  await page.click('#hyReview');await page.click('#all312');
  await page.waitForFunction(()=>document.querySelector('.hyFlow .now')?.textContent.includes('Результат'));
  assert.equal(requests.filter(q=>q.op==='feed058'&&!q.preview).length,1);
  assert(!requests.some(q=>q.op==='verifyRoot'));
  await page.click('#modalCancel');
  await page.locator('#hyTop').getByRole('button',{name:'Калибровка',exact:true}).click();
  await page.click('#universalMode090');
  const mesh=page.locator('#calMesh090');
  await page.selectOption('#calTarget090','cube');
  let bounds=await mesh.boundingBox();
  await page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  assert(Math.abs(Number(await page.inputValue('#calCoord090_2')))>.001);
  await page.selectOption('#calTarget090','wall');
  bounds=await mesh.boundingBox();
  await page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  assert.equal(await page.locator('#calPoint090 option').count(),1);
  await page.fill('#calCoord090_0','1.25');
  await page.click('#calEdit090');
  await page.selectOption('#calProjectors090',['pj']);
  await page.fill('#calHost090','192.0.2.1');
  await page.click('#calTransfer090');
  await page.getByText('Designer подтвердил точки: 1').waitFor();
  await page.click('#calCursorStart090');
  await page.getByText(/Крестик на PJ_01.*двигай стрелками/).waitFor();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.getByText('Крестик на PJ_01 · 401, 301 px').waitFor();
  const moves=requests.filter(q=>q.op==='calCursor090'&&q.action==='move');
  assert.deepEqual(moves.at(-1).pixel,[401,301]);
  assert(!requests.some(q=>q.op==='calLineup090'));
  await page.click('#calCursorStop090');
  await page.getByText('Крестик убран. Проектор вернулся к контенту.').waitFor();
  await page.click('#calOpenEditor090');
  await page.getByText(/В Designer выбери Line up points/).waitFor();
  await page.click('#calCloseEditor090');
  await page.getByText('Designer получил команду возврата к контенту.').waitFor();
  await page.click('#calRaster090');
  await page.fill('#calPixelX090','399');await page.fill('#calPixelY090','200');
  await page.locator('#calRaster090').focus();await page.keyboard.press('ArrowRight');
  assert.equal(await page.inputValue('#calPixelX090'),'400');
  await page.click('#calLineup090');
  await page.waitForFunction(()=>!document.querySelector('#calLineup090').disabled);
  assert.match(await page.innerText('#calStatus090'),/QuickCal подтверждён: PJ_01/);
  await page.click('#calRead090');
  await page.getByText(/Совмещение считано/).waitFor();
  await page.click('#modalOK');
  await page.click('#save');
  const saved=await page.evaluate(()=>loadProject(JSON.stringify(snapshot0214(project))).universalCal090);
  assert.deepEqual(saved.results[0].pixel,[405,201]);
  assert.equal(saved.points[0].xyz[0],1.25);
  assert.deepEqual(errors,[]);
  console.log('Compact 800×600 raster and zoom, physical Auto and repeat, volume/plane picking, QuickCal and save verified.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
