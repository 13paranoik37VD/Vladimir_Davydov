// Only the stage renderer enters this scope. Feed raster and export use normal media.
// Alpha-preserving variants of the editor's direct, mapped, layered and mask passes.
function directObjectMedia(o){if(!mediaShow||!o)return null;let a=mediaAsset(o.mediaId),el=mediaElement(a),[W,H]=resolution(o);if(!a||!mediaReady(el)||W<1||H<1)return null;let mask=o.type==='mask'?texture(o):null;if(o.type==='mask'&&!mask)return null;let key='hyView:'+'obj:'+o.id+':'+a.id+':'+W+':'+H+':'+(o.mediaFit||'native')+':'+(a.kind==='video'?mediaTick:0);let r=mediaFrameCache.get(key);if(r)return r;let [w,h]=mediaSize(W,H),c=mediaCanvas(w,h),g=c.getContext('2d');mediaFit(g,el,w,h,W,H,o.mediaFit||'native');if(mask){g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0,w,h)}if(mediaFrameCache.size>100)mediaFrameCache.clear();mediaFrameCache.set(key,c);return c}
const layerBaseMedia=function(o,force=false){if(!o||(!mediaShow&&!force))return null;if(!Array.isArray(o.contentMap)){if(force&&!mediaShow){let prev=mediaShow;try{mediaShow=true;return directObjectMedia(o)}finally{mediaShow=prev}}return directObjectMedia(o)}let [W,H]=resolution(o);if(!W||!H)return null;let key='hyView:'+'mapped:'+o.id+':'+W+':'+H+':'+JSON.stringify(o.contentMap)+':'+mediaTick;let old=mediaFrameCache.get(key);if(old)return old;let [w,h]=mediaSize(W,H,2400);let c=mediaCanvas(w,h),g=c.getContext('2d');g.imageSmoothingEnabled=false;for(let r of o.contentMap){let a=mediaAsset(r.assetId);if(!mapValid(r,a,W,H))continue;let el=mediaElement(a);if(!mediaReady(el))continue;if(meshValid0216(r.warpMesh)){let v=mapVertices0214(r,a,W,H);for(let i=0;i<v.length;i+=12){let dst=[],src=[];for(let j=i;j<i+12;j+=4){dst.push([v[j]*w,v[j+1]*h]);src.push([v[j+2]*a.w,v[j+3]*a.h])}mediaTriangle(g,el,dst,src)}continue}g.save();g.scale(w/W,h/H);g.translate(r.dx+r.dw/2,r.dy+r.dh/2);g.scale(r.flipX?-1:1,r.flipY?-1:1);g.rotate(rad(r.rot||0));let turn=(r.rot||0)%180!==0,dw=turn?r.dh:r.dw,dh=turn?r.dw:r.dh;g.drawImage(el,r.sx,r.sy,r.sw,r.sh,-dw/2,-dh/2,dw,dh);g.restore()}if(o.type==='mask'){let m=texture(o);if(m){g.globalCompositeOperation='destination-in';g.drawImage(m,0,0,w,h)}}if(mediaFrameCache.size>100)mediaFrameCache.clear();mediaFrameCache.set(key,c);return c};
const maskBase=function(o,force=false){if(!o||(!mediaShow&&!force))return null;let layers=layerList(o).filter(x=>x.enabled&&mediaAsset(x.assetId)),clips=activeClips(o);if(!layers.length&&!clips.length)return layerBaseMedia(o,force);let [W,H]=resolution(o);if(!W||!H)return null;let key='hyView:'+'composite:'+o.id+':'+mediaTick;let old=mediaFrameCache.get(key);if(old)return old;let [w,h]=mediaSize(W,H,2400),c=mediaCanvas(w,h),g=c.getContext('2d'),base=layerBaseMedia(o,force);if(base)g.drawImage(base,0,0,w,h);for(let l of layers)layerDraw(g,mediaElement(mediaAsset(l.assetId)),l,w,h,W,H);for(let {c:l,t,r} of clips){let a=mediaAsset(l.assetId),el=clipElement(a,t.id+':'+l.id,r.time-l.start+(l.inPoint||0),r.playing);if(l.fit==='mapping'&&Array.isArray(o.contentMap)){for(let region of o.contentMap)layerDraw(g,el,{...l,region},w,h,W,H)}else layerDraw(g,el,{...l,fit:l.fit==='mapping'?'native':l.fit},w,h,W,H)}if(o.type==='mask'){let m=texture(o);if(m){g.globalCompositeOperation='destination-in';g.drawImage(m,0,0,w,h)}}mediaFrameCache.set(key,c);return c};
const hyAlphaMedia=function(o,force=false){let base=maskBase(o,force);if(!o?.opacityMask022||(!mediaShow&&!force))return base;let a=mediaAsset(o.opacityMask022.id),im=a&&mediaElement(a);if(!a||!mediaReady(im))return base;let [W,H]=resolution(o);if(!W||!H)return base;let key='hyView:'+'opacity022:'+o.id+':'+mediaTick+':'+o.opacityMask022.id+':'+o.opacityMask022.mode,old=mediaFrameCache.get(key);if(old)return old;let [w,h]=mediaSize(W,H,2400),c=mediaCanvas(w,h),g=c.getContext('2d'),m=mediaCanvas(w,h),mg=m.getContext('2d',{willReadFrequently:true});if(base)g.drawImage(base,0,0,w,h);else{g.fillStyle='#fff';g.fillRect(0,0,w,h)}mg.drawImage(im,0,0,w,h);if(o.opacityMask022.mode!=='alpha'){let d=mg.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){let l=(.2126*d.data[i]+.7152*d.data[i+1]+.0722*d.data[i+2])/255;d.data[i+3]*=o.opacityMask022.mode==='white'?l:1-l}mg.putImageData(d,0,0)}g.globalCompositeOperation='destination-in';g.drawImage(m,0,0);mediaFrameCache.set(key,c);return c};
const hyFrames=new WeakMap();
function hySurface(o,p=project){
 return o&&(o.type==='surface'||o.type==='model'&&p.ice0528?.surfaceId===o.id)
}
function hyStyle(o,p=project){
 const ice=p.ice0528?.surfaceId===o.id||/(^|[^a-zа-яё])(ice|л[её]д)([^a-zа-яё]|$)/i.test(o.name);
 return o.hyView||{kind:ice?'ice':'plain',opacity:ice?70:100}
}
function hyTexture(o){
 if(!hySurface(o))return objectMedia(o);
 const style=hyStyle(o);
 if(style.kind==='plain'&&style.opacity===100)return objectMedia(o);
 const layer=hyAlphaMedia(o)
 const [W,H]=resolution(o),[w,h]=layer?[layer.width,layer.height]:mediaSize(W||1200,H||600,1536);
 const key=[w,h,style.kind,style.opacity,o.color].join('/');
 const old=hyFrames.get(o);
 if(old?.key===key&&old.layer===layer)return old.canvas;
 const canvas=mediaCanvas(w,h),g=canvas.getContext('2d');
 g.fillStyle=style.kind==='ice'?'#c5e1ed':o.color||'#e4e9ec';g.fillRect(0,0,w,h);
 if(style.kind==='ice'){
  g.save();g.scale(w/1200,h/600);
  for(const x of [65,400,600,800,1135]){
   g.fillStyle=x===400||x===800?'#4785bc':'#c96a7c';g.fillRect(x-2,0,4,600)
  }
  for(const [x,y] of [[600,300],[175,158],[175,442],[1025,158],[1025,442]]){
   g.strokeStyle=x===600?'#4785bc':'#c96a7c';g.lineWidth=3;g.beginPath();g.arc(x,y,82,0,2*Math.PI);g.stroke();g.fillStyle=g.strokeStyle;g.beginPath();g.arc(x,y,6,0,2*Math.PI);g.fill()
  }
  if(o.type==='surface'){
   g.globalCompositeOperation='destination-in';g.beginPath();g.roundRect(0,0,1200,600,154);g.fill()
  }
  g.restore()
 }
 if(layer){if(style.kind==='ice'&&o.type==='surface')g.globalCompositeOperation='source-atop';g.globalAlpha=style.opacity/100;g.drawImage(layer,0,0,w,h)}
 hyFrames.set(o,{key,layer,canvas});return canvas
}
;(function(){
 const load=loadProject;
 loadProject=function(raw){
  const p=load(raw),src=JSON.parse(raw),values=new Map(src.objects.map(o=>[o.id,o.hyView]));
  for(const o of p.objects){
   const v=values.get(o.id);delete o.hyView;
   if(v&&hySurface(o,p)&&['ice','plain'].includes(v.kind)&&Number.isFinite(v.opacity))o.hyView={kind:v.kind,opacity:Math.max(0,Math.min(100,v.opacity))}
  }
  return p
 };
 const inspect=renderInspector;
 renderInspector=function(){
  inspect.apply(this,arguments);
  const o=obj();if(!hySurface(o)||tab!=='stage')return;
  const v=hyStyle(o),section=document.createElement('section');
  section.className='hyMaterial';
  section.innerHTML='<h3>Вид поверхности</h3><div class="hyChoices"><button id="hyIceView">Лёд</button><button id="hyPlain">Полотно</button></div><label>Прозрачность PNG <output></output><input type="range" min="0" max="100" step="1" id="hyAlpha"></label><small>Только вид в 3D · без изменений Feeds</small>';
  const host=$('#inspector');host.insertBefore(section,host.querySelector('.inspector024')?.nextSibling||host.firstChild);
  const add=document.createElement('button');add.textContent='+ PNG на поверхность';add.className='wide';
  add.onclick=()=>{if(Array.isArray(o.contentMap)){switchTab('mapping');$('#mapImport')?.click()}else pickMedia(o.id)};
  section.append(add);
  const slider=section.querySelector('input'),out=section.querySelector('output');
  for(const [i,b] of [...section.querySelectorAll('.hyChoices button')].entries()){
   const kind=i?'plain':'ice';
   b.classList.toggle('chosen',v.kind===kind);
   b.onclick=()=>{if(v.kind!==kind)change(()=>{o.hyView={kind,opacity:kind==='ice'?70:100}})}
  }
  slider.value=100-v.opacity;out.textContent=slider.value+' %';
  slider.oninput=()=>{
   out.textContent=slider.value+' %';
   const prev=o.hyView;
   try{o.hyView={kind:v.kind,opacity:100-Number(slider.value)};draw()}
   finally{if(prev)o.hyView=prev;else delete o.hyView}
  };
  slider.onchange=()=>change(()=>{o.hyView={kind:v.kind,opacity:100-Number(slider.value)}})
 }
})();

// All three stage renderers query the calibration preview hook before objectMedia.
const originalPlane=calibratedPlaneMedia;
calibratedPlaneMedia=function(o){
 const image=originalPlane(o);
 if(image||!hySurface(o))return image;
 const style=hyStyle(o);
 return style.kind==='ice'||style.opacity!==100?hyTexture(o):null
};
