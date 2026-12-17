const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:1366,height:850}});
 const url='http://127.0.0.1:18767/';
 const identity=['Fixture','stage','uid'];
 let stage=[],verified=false;
 const requests=[],confirmations=[],errors=[];
 try{
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('dialog',d=>{confirmations.push(d.message());return d.dismiss()});
  await page.route('**/*',async route=>{
   const r=route.request();
   if(!r.url().startsWith(url))return route.abort();
   if(r.method()==='POST'&&r.url().endsWith('/show/0310')){
    const q=r.postDataJSON();requests.push(q);
    if(q.op==='probe')return route.fulfill({json:{value:{show037:true,status:'OK',identity,stage}}});
    if(q.op==='inventory058')return route.fulfill({json:{value:{show0310:true,status:'OK',identity,machines:[{uid:'solo',role:'Solo',name:'Fixture',feed:{uid:'active',heads:[],rects:[]}}]}}});
    if(q.op==='visibleVirtual080')return route.fulfill({json:{value:{show0310:true,status:'VISIBLE_UNAVAILABLE',identity,message:'Fixture: no direct display inventory'}}});
    if(q.op==='virtualFeed080'){
     assert(!q.stamp);
     return route.fulfill({json:{value:{show0310:true,status:'PREVIEW',identity,stamp:'a'.repeat(64),jobs:q.servers.map((x,i)=>({name:x.name,heads:x.heads,rects:x.tiles.length,uid:verified?'feed-'+i:'',path:'objects/feedscene/fixture_'+i+'.apx'}))}}});
    }
    if(!['projectList','projectSave','reportSave','projectRead'].includes(q.op))return route.abort();
   }
   return route.continue()
  });
  await page.goto(url);await page.click('#demoHome300');
  stage=await page.evaluate(()=>{
   const p=blank();p.name='Virtual fixture';
   Object.assign(p.server,{count:6,outputs:4,width:1920,height:1080,split:true});
   p.virtualServerNames080=['Main A','Main B','Left A','Left B','LED A','LED B'];
   p.feedRaster080='6.4=2048x1080';
   p.objects=Array.from({length:22},(_,i)=>make('projector','PJ '+(i+1),{id:'p'+i,pxW:800,pxH:600}));
   p.feedLayout=p.objects.map((o,i)=>newTile(o,0,0,800,600,Math.min(i,20),i===21?805:5,12));
   setProject(p);
   return p.objects.map((o,i)=>({kind:'projector',name:o.name,path:'objects/projector/pj '+(i+1)+'.apx',uid:String(i+1),resolution:[800,600]}))
  });
  const hit=(parent,name)=>page.locator(parent).getByRole('button',{name,exact:true}).click();
  await hit('header','Синхронизация');
  const virtualOption=page.locator('#feedMode058 option[value=detached]');
  assert.equal(await virtualOption.count(),1);
  const feedIndex=await page.locator('#mode057').evaluate(e=>Array.from(e.options).findIndex(o=>o.value==='feeds'));
 await page.locator('.hyRows button').nth(feedIndex).click();
  await page.locator('#panel0534').evaluate(e=>e.open=true);
  await page.selectOption('#feedMode058','auto');
  await page.locator('#connect050').evaluate(e=>e.open=true);
  await page.fill('#host310','192.0.2.1');
  await page.click('#hyReview');
  await page.waitForSelector('#all312:visible');
  await Promise.all([page.waitForEvent('dialog',{timeout:10000}),page.click('#all312')]);
  const q=requests.find(x=>x.op==='virtualFeed080');
  assert(requests.some(r=>r.op==='inventory058'));
  assert.equal(q.servers.length,6);
  assert.deepEqual(q.servers[5].heads[3],[2048,1080]);
  assert.equal(q.servers[0].name,'Main A');
  assert.equal(q.servers.reduce((n,s)=>n+new Set(s.tiles.map(t=>t.head)).size,0),21);
  assert.deepEqual(q.servers[5].tiles[1].dst,[805,12,800,600]);
  assert.match(confirmations[0],/Feed Scene/);
  assert.equal(await page.locator('#feedInventory058').isVisible(),false);
  verified=true;
  await page.click('#virtualRecheck080');
  await page.waitForFunction(()=>document.querySelector('#summary0534').textContent.includes('6 из 6'));
  assert.match(await page.innerText('#board0534'),/fixture_0/);
  assert.match(await page.innerText('#board0534'),/805, 12/);
  assert.equal(await page.locator('.virtualHeadFrame080').count(),24);
  assert.equal(await page.locator('.virtualHeadTile080').count(),22);
  assert.match(await page.innerText('#summary0534'),/21 из 24 · 22 FeedRect/);
  await page.fill('#host310','192.0.2.2');
  assert.match(await page.innerText('#summary0534'),/Сверь сохранённые сцены/);

  assert(!requests.some(r=>['feed058','feedUndo0534'].includes(r.op)));
  assert.deepEqual(errors,[]);
  console.log('Virtual mode UI sent the original 6×4 layout with 21 occupied outputs and requested explicit confirmation.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
