// Run from the repository root: node tests/feeds_sources_062.cjs
// Tests execute actual base editor functions plus the installed-app override.
const fs=require('node:fs');
const base=fs.readFileSync('D3_Project_Builder.html','utf8');
const bundle=fs.readFileSync('updates/show0310.js','utf8');
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)throw Error('Missing source: '+a);return s.slice(i,j)};
const funcs=slice(base,'function isFeedSource(','function newTile(')+slice(base,'function newTile(','function editLayout(')+slice(base,'function autoPackFeeds()','const feedPresets=')+slice(base,'function exportCSV()','function renderChecks()')+slice(bundle,' function feedPlan050()',' async function buildFeeds050(');
const patch=slice(bundle,' function isFeedSource062(',' // Local folders');
const run=`
let count=0;
function check(v,msg){if(!v)throw Error(msg);count++}
function normalized(x){return Array.isArray(x)?x.map(normalized):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,normalized(x[k])])):x}
function eq(a,b,msg){check(JSON.stringify(normalized(a))===JSON.stringify(normalized(b)),msg+' expected '+JSON.stringify(b)+' got '+JSON.stringify(a))}
let serial=0,feedResult=null,rows;
const uid=()=>String(++serial),resolution=o=>[o.w,o.h],$=()=>({value:''}),feedRasters0534=()=>({}),csv=r=>{rows=r},say=()=>{};
const make=(id,type,w=1920,h=1200,extra={})=>({id,name:id,type,visible:true,w,h,...extra});
const pj=Array.from({length:14},(_,i)=>make('PJ_'+String(i+1).padStart(2,'0'),'projector'));
const targets=[make('ICE','model',12000,6000,{mapped:true}),make('SURFACE','surface'),make('OBJ','model',1920,1200,{mapped:true}),make('MASK','mask')];
const project={name:'fixture',objects:[...targets,...pj],server:{count:4,outputs:4,width:1920,height:1200,split:false,fps:50}};
const basePredicate=isFeedSource;
// Simulate historical installed editor, where the base HTML is not replaced.
isFeedSource=o=>['led','ring','curve','projector','mask'].includes(o.type)||o.type==='model'&&o.mapped;
check(isFeedSource(targets[0]),'reproduce legacy classification');
check(packFeeds().outs.filter(o=>o.items.length).length===16,'reproduce occupied outlets');
`+patch+`
for(const target of targets){eq(basePredicate(target),false,'base excludes '+target.id);eq(isFeedSource(target),false,'installed excludes '+target.id)}
for(const type of ['led','ring','curve','projector']){check(isFeedSource(make(type,type)),'physical type '+type);check(basePredicate(make(type,type)),'base physical type '+type)}
check(!isFeedSource(null),'missing source');
const occupied=()=>packFeeds().outs.filter(o=>o.items.length);
eq(occupied().length,14,'14 projectors on 16 outputs');
eq(packFeeds().unplaced.length,0,'no false unplaced surfaces');
eq(sourceTiles().length,14,'source count');
eq(feedPlan050().tiles.map(t=>t.name),pj.map(t=>t.name),'final plan');
eq(feedPlan050().problems,[],'no false problems');
exportCSV();eq(rows.length,15,'CSV only PJ plus header');
const before=sourceTiles().map(t=>({...t}));
const old=targets.map((o,i)=>newTile(o,0,0,o.w,o.h,14+i%2,0,0));
project.feedLayout=[...before,...old];feedResult=null;
eq(sourceTiles(),before,'existing PJ assignments retained');
eq(occupied().length,14,'legacy surface assignments do not occupy outputs');
eq(validateStoredLayout(project.feedLayout,project),before,'loaded PJ layout retained, excluded source rows filtered');
eq(feedPlan050().tiles.length,14,'legacy final plan excludes surface');
project.objects=[...targets];delete project.feedLayout;feedResult=null;
eq(occupied().length,0,'surface-only scene uses zero outputs');
eq(feedPlan050().tiles,[],'surface-only plan empty');
project.objects=[...targets,...pj,make('LED','led',3840,1200,{pxW:192,pxH:120})];feedResult=null;
eq(occupied().length,16,'mixed scene uses all 16 outputs');
const led=sourceTiles().filter(t=>t.id==='LED');
eq(led.length,2,'LED split into two parts');
eq(led.map(t=>t.sx).sort((a,b)=>a-b),[0,1920],'LED source slices preserved');
eq(led.reduce((n,t)=>n+t.w*t.h,0),3840*1200,'LED area retained');
eq(feedPlan050().tiles.length,16,'mixed plan includes both LED fragments');
eq(feedPlan050().problems,[],'mixed plan valid');
exportCSV();eq(rows.length,17,'mixed CSV no surface');
return count;
`;
const count=new Function(funcs+run)();
console.log('Feeds 062 source classification: '+count+' checks passed');

// Migration tests, using actual source functions.
const migration=slice(bundle,' function migrateFeeds062(',' function installFeedMigration062(');
const extra=new Function(funcs+'\nlet feedResult=null;\n'+patch+migration+`
let n=0;const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(m+' got '+JSON.stringify(a));n++};
const custom={id:'a',name:'Custom LED',type:'model',mapped:true,hasUV:true,exportRole0517:'led',visible:true};
const surf={id:'b',name:'Surface',type:'model',mapped:true,hasUV:true,exportRole0517:'surface',visible:true};
const mask={id:'c',name:'Mask',type:'mask',visible:true};
const tile=id=>({id,key:id,sx:0,sy:0,w:1920,h:1080,x:0,y:0,out:0,fullW:1920,fullH:1080});
const p={objects:[custom,surf,mask]},src={objects:p.objects,feedLayout:['a','b','c'].map(tile)};
migrateFeeds062(src,p);
eq(p.feedLayout.map(t=>t.id),['a'],'explicit OBJ LED retained');
eq(p.feedReview062.map(t=>t.id),['b','c'],'legacy review retained');
eq(migrateFeeds062(p,{objects:[custom,surf,mask]}).feedReview062.length,2,'review reload');
eq(isFeedSource({...mask,feedRole062:'led'}),true,'explicit PNG screen');
eq(isFeedSource({...custom,hasUV:false}),false,'invalid OBJ not output');
return n;`)();
console.log('Feeds 062 migration: '+extra+' checks passed');
