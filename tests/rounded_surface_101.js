// Run against the built editor. No bridge or Designer connection.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const html = require('fs').readFileSync(process.argv[2], 'utf8')
  .replace('function open0310(prefill={}){','window.testOpen=open0310;function open0310(prefill={}){')
  .replace('function stagePlan312(){', 'window.testStagePlan=stagePlan312;function stagePlan312(){');
(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1366,height:800}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    await page.route('**/*', route => route.request().resourceType() === 'document'
      ? route.fulfill({ contentType:'text/html',body:html }) : route.abort());
    await page.goto('http://127.0.0.1:18767/');
    await page.waitForFunction(() => !!window.alphaStageTools);
    await page.evaluate(() => {
      document.querySelectorAll('dialog').forEach(d => d.close());
      const p=blank(),o=make('surface','Rink');
      p.objects=[o];p.projectId300='surface-test';setProject(p);switchTab('stage');
      testOpen();document.querySelectorAll('dialog').forEach(d => d.close());
      alphaStageTools.editors.open(o);
    });
    async function edit(key,value) {
      const field=page.locator('input[data-key="'+key+'"]:visible').first();
      await field.click();
      await field.fill(value);
      await field.press('Enter');
    }
    const radius=()=>page.evaluate(()=>project.objects[0].cornerRadius);
    assert.equal(await radius(),0);
    await edit('cornerRadius','17/2');
    assert.equal(await radius(),8.5);
    const result=await page.evaluate(()=>{
      const o=project.objects[0],face=mesh(o,false)[0],plan=testStagePlan().objects[0];
      const saved=JSON.stringify(project),restored=loadProject(saved).objects[0];
      const legacy=JSON.parse(saved);delete legacy.objects[0].cornerRadius;
      const circle=mesh({...o,width:17,height:17},false)[0].v;
      return {count:project.objects.length,restored:restored.cornerRadius,
        legacy:loadProject(JSON.stringify(legacy)).objects[0].cornerRadius,
        points:face.v.length,triangles:mesh(o,true).length,designer:plan.body.faces?.length,
        kind:plan.kind,role:plan.body.meshRole0517,rotation:plan.body.rot,
        uv:face.v.every(([x,y],i)=>Math.abs(face.uv[i][0]-x/60-.5)<1e-8&&Math.abs(face.uv[i][1]-y/30-.5)<1e-8),
        area:face.v.reduce((s,[x,y],i,a)=>{const [u,v]=a[(i+1)%a.length];return s+(x*v-y*u)/2},0),
        circle:circle.every(([x,y])=>Math.abs(Math.hypot(x,y)-8.5)<1e-7)};
    });
    console.log(result);
    assert.equal(result.count,1);
    assert.equal(result.restored,8.5);
    assert.equal(result.legacy,0);
    assert.ok(result.points>32 && result.uv && result.circle);
    assert.ok(Math.abs(result.area-(1800-(4-Math.PI)*8.5**2))<.1);
    assert.equal(result.triangles,result.points);
    assert.equal(result.designer,result.points);
    assert.equal(result.kind,'surface');
    assert.equal(result.role,'surface');
    assert.deepEqual(result.rotation,[90,0,0]);
    const payload=await page.evaluate(()=>testStagePlan().objects[0].body);
    const bridge=require('node:child_process').execFileSync('python3',['-B','-c',
      'import json,sys,d3pb_mesh036 as m; print(m.obj_file(json.load(sys.stdin))[1]["triangles"])'],
      {cwd:require('node:path').dirname(process.argv[2]),input:JSON.stringify(payload)});
    assert.equal(Number(bridge.toString()),result.points);
    await edit('height','10');
    assert.equal(await radius(),5);
    await page.evaluate(()=>undo());
    assert.equal(await radius(),8.5);
    await edit('cornerRadius','0');
    assert.deepEqual(await page.evaluate(()=>[mesh(project.objects[0],false)[0].v.length,
      !!testStagePlan().objects[0].mesh]),[4,false]);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
