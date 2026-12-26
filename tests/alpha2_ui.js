const assert=require('node:assert/strict');
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{let b=await chromium.launch({channel:'chrome',headless:true});try{
let p=await b.newPage({viewport:{width:1366,height:800}});p.on('pageerror',e=>console.log(e.message));
await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:fs.readFileSync(process.argv[2])}):r.abort());
await p.goto('http://127.0.0.1:18767/');await p.waitForFunction(()=>window.alphaLocale && window.alphaStageTools);
await p.evaluate(()=>{ document.querySelectorAll('dialog').forEach(d=>d.close()); switchTab('stage'); renderShow(); });
await checkTimelineHeader(p);
await checkLayout(p);
await p.setViewportSize({width:1366,height:800});
await checkActions(p);
await p.evaluate(()=>{
 const picker=document.querySelector('option[value=en]').parentElement;
 picker.value='en';picker.dispatchEvent(new Event('change'));
});
await p.reload();
await p.waitForFunction(()=>window.alphaLocale && document.documentElement.lang==='en');
await p.evaluate(()=>{
 document.querySelectorAll('dialog').forEach(d=>d.close());
 document.querySelector('#hySyncButton').click();
});
await p.waitForFunction(()=>document.querySelector('.hyRows b')?.textContent==='Entire project');
assert.equal(await p.locator('.hyRows b').count(),6);
assert.equal(await p.locator('.hyRows b').evaluateAll(nodes=>nodes.some(e=>/[а-яё]/i.test(e.textContent))),false);
}finally{await b.close()}})()

async function checkLayout(p){
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const [width,height] of [[1366,800],[1024,720],[1920,1080]]){
 await p.setViewportSize({width,height});
 const report=await p.evaluate(async()=>{
  const q=s=>document.querySelector(s),wait=()=>new Promise(r=>setTimeout(r,80));
  if(!project.objects.length)setProject(demo());
  switchTab('stage');
  q('#tlAdd').click();q('#tlAdd').click();await wait();
  const names=showData().timelines.length;
  const target=project.objects.find(o=>o.type==='surface');
  const canvas=document.createElement('canvas');canvas.width=160;canvas.height=90;
  const asset={id:uid(),kind:'image',w:160,h:90,data:canvas.toDataURL(),name:'Fixture'};
  project.media=[asset];target.mediaId=asset.id;target.pxW=160;target.pxH=90;
  window.alphaMappingDraft.openFor(target.id);await wait();
  let rect=q('.alpha-map-work')?.getBoundingClientRect();
  const mapping=[rect?.width,rect?.height,q('#mapCanvas_dst')?.width];
  window.alphaStageTools.tools.close('mapping');
  const pj=project.objects.find(o=>o.type==='projector');
  calPJ=pj.id;
  pj.calibration={...defaultCal(),corners:[[.012345,0],[1,0],[1,1],[0,1]]};
  window.alphaStageTools.calibrationMode('manual');await wait();
  const manual=[q('#calx0')?.parentElement.hidden,q('#cale0')?.parentElement.hidden];
  q('#cale0').value='12';q('#calApply').click();
  if(pj.calibration.edges[0]!==.12||pj.calibration.corners[0][0]!==.012345)throw Error('Manual blend modified raster');
  window.alphaStageTools.tools.close('calibration');
  switchTab('feed');await wait();const feed=q('#feed').offsetWidth;
  switchTab('stage');await wait();
  const picker=[...document.querySelectorAll('select')].find(x=>x.querySelector('option[value=en]'));
  picker.value='en';picker.dispatchEvent(new Event('change'));await wait();
  const en=q('#hyTop').textContent;picker.value='ru';picker.dispatchEvent(new Event('change'));
  return {names,mapping,manual,feed,en,overflow:document.documentElement.scrollWidth-innerWidth,buttons:q('#show').querySelectorAll('#clipAdd').length};
 });
 console.log(report);assert.deepEqual(report.manual,[true,false]);assert.equal(report.overflow,0);assert(report.names>=2&&report.feed>0&&report.mapping[0]>0&&report.en.includes('Objects'));
 }
 assert.deepEqual(errors,[]);
}


async function checkActions(p){
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const original=await p.evaluate(()=>{
 setProject(demo());switchTab('stage');document.querySelector('#tlAdd').click();
 const tl=showData().timelines[0],target=project.objects[0];
 for(const start of [2,8])tl.clips.push({name:'fixture',id:uid(),duration:4,start,targets:[target.id],opacity:1,fit:'stretch'});
 renderShow();return tl.clips.map(c=>c.id)
 });
 async function drag(sel,x,y){
 const loc=p.locator(sel).first(),b=await loc.boundingBox();if(!b)throw Error(sel);
 console.log(sel,b);await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width/2+x,b.y+b.height/2+y,{steps:5});await p.mouse.up()
 }
 await drag('.alpha-duration',50,0);await drag('.tlclip',65,0);await drag('.tlrow > span',0,30);
 const rows=await p.evaluate(()=>showData().timelines[0].clips.map(c=>[c.id,c.duration,c.start]));
 assert.equal(rows[1][0],original[0]);
 assert(rows[1][1]>4 && rows[1][2]>2);
 const uvResult=await p.evaluate(()=>{
 const model=Object.assign(make('surface','Folded'),parseOBJ('v -1 -1 0\nv 1 -1 0\nv 1 1 0\nv -1 1 0.3\nvt 0 0\nvt 1 0\nvt 1 1\nvt 0 1\nf 1/1 2/2 3/3\nf 1/1 3/3 4/4'),{type:'model',mapped:true,scale:1,pxW:512,pxH:512});
 project.objects.push(model);selected=model.id;renderAll();alphaMappingDraft.openFor(model.id);
 const buttons=[...document.querySelectorAll('#mapping button')];
 const uv=buttons.find(b=>b.textContent.includes('UV'));if(!uv)return buttons.map(b=>b.textContent);
 uv.click();const c=document.querySelector('#uvCanvas0514'),toggle=document.querySelector('#uvFace0514 + label input');const before=c.toDataURL();toggle.click();return [before!==c.toDataURL(),c.width]
 });
 assert.deepEqual(uvResult,[true,512]);
 const editors=await p.evaluate(()=>{
  const model=project.objects.find(o=>o.name==='Folded');
  const button=[...document.querySelectorAll('#mapping button')].find(b=>b.textContent.includes('UV'));
  button.click();
  const windows=[...document.querySelectorAll('[data-alpha-tool^="form:uv:"]')];
  const first=windows[0].querySelector('#uvFace0514 + label input');
  const second=windows[1].querySelector('#uvFace0514 + label input');
  const result=[windows.length,first.checked,second.checked,model.faces.length];
  alphaStageTools.tools.close('mapping');
  return [...result,windows.some(node=>node.isConnected)];
 });
 assert.deepEqual(editors,[2,false,true,2,false]);
 const cal=await p.evaluate(()=>{
 document.querySelector('#modal').close();alphaStageTools.tools.close('mapping');workspaceUI080.openUniversalCal();
 const q=s=>document.querySelector('[id$="'+s+'"]'),sel=q('calProjectors090');if(!sel)return [...document.querySelectorAll('select[multiple]')].map(e=>e.id);
 for(const o of sel.options)o.selected=true;sel.dispatchEvent(new Event('change'));q('calAuto090').click();
 const initial=[...q('calPoint090').options].map(option=>option.value);
 q('calAuto090').click();
 if(initial.join()!==[...q('calPoint090').options].map(option=>option.value).join())throw Error('Repeated generation changed marker IDs');
 q('calCount090').value='4';q('calAuto090').click();
 if(q('calPoint090').options.length>=initial.length)throw Error('QuickCal count did not decrease');
 return [q('calStatus090').textContent,q('calPoint090').options.length]
 });
 console.log(cal);assert(cal[1]>0);assert.deepEqual(errors,[]);
}


async function checkTimelineHeader(p){
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.evaluate(()=>{setProject(demo());switchTab('stage');renderShow()});
 const more=p.locator('header .alpha-timeline-bar [aria-controls]');
 await more.click();
 await p.locator('#tlAdd').click();
 await p.locator('#transportAdd').click();
 await p.keyboard.press('Escape');
 const bar=p.locator('header .alpha-timeline-bar');
 await bar.locator('button').filter({hasText:'▶'}).click({timeout:2000});
 await p.waitForFunction(()=>document.querySelector('.alpha-timeline-timecode').textContent!=='00:00:00:00',null,{timeout:2500});
 await bar.locator('button').filter({hasText:'Ⅱ'}).click({timeout:2000});
 await bar.locator('button').filter({hasText:'■'}).click({timeout:2000});
 assert.equal(await bar.locator('output').innerText(),'00:00:00:00');
 await p.locator('.alpha-timeline-toggle').click();
 assert(!await p.locator('.tlgrid').isVisible());
 await more.click();
 await p.locator('.alpha-timeline-overflow button').filter({hasText:/^\+$/}).click({timeout:2000});
 await p.keyboard.press('Escape');
 await p.locator('.alpha-timeline-toggle').click();
 assert.equal(await p.locator('.tlgrid').evaluate(e=>e.style.minWidth),'200%');
 await more.click();await p.locator('.alpha-timeline-overflow button').last().click();
 await p.keyboard.press('Escape');
 for(const width of [720,800,1024,1280,1366,1440,1560,1600,1720,1920,2560]){
  await p.setViewportSize({width,height:800});
  await p.waitForTimeout(70);
  const metrics=await bar.evaluate(b=>{
   const slot=b.parentElement,h=slot.parentElement;
   const height=h.offsetHeight;
   const old=slot.style.minWidth,style=h.className;
   slot.style.minWidth='0px';h.classList.remove('alpha-tight-transport');
   const baseline=h.offsetHeight;
   slot.style.minWidth=old;h.className=style;
   return {height,baseline,space:slot.clientWidth,used:b.scrollWidth};
  });
  assert(metrics.height<=metrics.baseline && metrics.used<=metrics.space+1,JSON.stringify({width,...metrics}));
  await more.click();
  assert(await p.locator('.alpha-timeline-timecode').isVisible());
  assert(await p.locator('#clipAdd').isVisible());
  assert(await p.locator('#tlAdd').isVisible());
  await p.keyboard.press('Escape');
  assert(!await p.locator('#tlAdd').isVisible());
 }
 await p.setViewportSize({width:1366,height:800});
 await p.evaluate(()=>{switchTab('feed')});
 assert(!await bar.isVisible());
 await p.evaluate(()=>{switchTab('stage')});
 assert.deepEqual(errors,[]);
}
