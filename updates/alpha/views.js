/* Stage viewports share the verified renderer and project model. The active
   viewport owns the original canvas and its existing engineering controls. */
(function (scope) {
  'use strict';

  function layoutIndices(count, expanded = null) {
    if (![1, 2, 4].includes(count)) throw Error('Unsupported view count');
    if (expanded !== null && Number.isInteger(expanded) && expanded >= 0 && expanded < count) return [expanded];
    return Array.from({ length: count }, (_, index) => index);
  }

  function oppositeBasis(mode) {
    const bases = {
      bottom: { right: [1, 0, 0], up: [0, 0, 1], depth: [0, -1, 0] },
      back: { right: [-1, 0, 0], up: [0, 1, 0], depth: [0, 0, -1] },
      left: { right: [0, 0, 1], up: [0, 1, 0], depth: [-1, 0, 0] },
    };
    return bases[mode] || null;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { layoutIndices, oppositeBasis };
    return;
  }

  const stage = document.querySelector('#stage');
  const viewbar = stage?.querySelector('.viewbar');
  if (!stage || !viewbar || !canvas) return;
  const primary = canvas;
  primary.tabIndex = -1;
  primary.addEventListener('pointerdown', () => primary.focus({ preventScroll: true }), true);
  const baseDraw = draw;
  const baseBasis = cameraBasis;
  const baseEngineStatus = engineStatus026;
  const modes = [['orbit','Перспектива'],['top','Сверху'],['bottom','Снизу'],['front','Спереди'],['back','Сзади'],['left','Слева'],['side','Справа'],['projector','Из проектора']];
  const storageKey = 'd3pb-alpha-views-v1';
  const copyCamera = value => ({ ...value, pan: value.pan.slice() });
  const initialCamera = copyCamera(camera);
  function readSettings() {
    try { return JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; }
    catch { return {}; }
  }
  function validCamera(value) {
    return value && modes.some(([mode]) => mode === value.mode) && Array.isArray(value.pan) && value.pan.length === 3 &&
      value.pan.every(Number.isFinite) && [value.zoom,value.yaw,value.pitch].every(Number.isFinite) && value.zoom > 0;
  }
  const saved = readSettings();
  let count = [1,2,4].includes(saved.count) ? saved.count : 1;
  let active = Number.isInteger(saved.active) && saved.active >= 0 && saved.active < count ? saved.active : 0;
  let expanded = Number.isInteger(saved.expanded) && saved.expanded >= 0 && saved.expanded < count ? saved.expanded : null;
  let frame = 0;
  let saveTimer = 0;
  let painting = false;
  let lastPreview = 0;
  const grid = document.createElement('div');
  grid.id = 'alpha-view-grid';
  const views = [];
  for (let index = 0; index < 4; index++) {
    const section = document.createElement('section');
    section.className = 'alpha-view';
    const heading = document.createElement('div');
    heading.className = 'alpha-view-heading';
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Вид ' + (index + 1));
    for (const [mode, label] of modes) select.add(new Option(label, mode));
    const projector = document.createElement('select');
    projector.setAttribute('aria-label', 'Проектор вида ' + (index + 1));
    const fitButton = document.createElement('button');
    fitButton.type = 'button'; fitButton.textContent = 'Fit'; fitButton.title = 'Вписать сцену в вид';
    const maximize = document.createElement('button');
    maximize.type = 'button'; maximize.textContent = '↗'; maximize.setAttribute('aria-label','Развернуть или восстановить вид ' + (index+1));
    heading.append(select, projector, fitButton, maximize);
    const holder = document.createElement('div');
    holder.className = 'alpha-view-canvas';
    const preview = document.createElement('canvas');
    preview.setAttribute('aria-label', 'Предпросмотр вида ' + (index + 1));
    holder.append(preview);
    section.append(heading, holder);
    grid.append(section);
    const previous = saved.cameras?.[index];
    const view = { section, holder, preview, select, projector, maximize,
      camera: validCamera(previous) ? copyCamera(previous) : { ...copyCamera(initialCamera), mode: ['orbit','top','front','side'][index] } };
    views.push(view);
    section.addEventListener('pointerenter', () => { if (!pointer) activate(index); });
    select.addEventListener('change', () => {
      const mode = select.value;
      activate(index);
      camera.mode = mode;
      if (camera.mode === 'projector') camera.projectorId = projector.value || project.objects.find(o => o.type === 'projector')?.id;
      applyProjectionView();
      if (camera.mode !== 'projector') fit();
      else draw();
      persist();
    });
    projector.addEventListener('change', () => { const id=projector.value; activate(index); camera.projectorId=id; applyProjectionView(); draw(); persist(); });
    fitButton.addEventListener('click', () => { activate(index); if (camera.mode === 'projector') applyProjectionView(); else fit(); draw(); persist(); });
    maximize.addEventListener('click', () => { activate(index); expanded = expanded === null ? index : null; layout(); });
  }
  primary.before(grid);
  views[active].holder.replaceChildren(primary);
  camera = copyCamera(views[active].camera);

  function selectedProjector() {
    return project.objects.find(o => o.id === camera.projectorId && o.type === 'projector');
  }
  function applyProjectionView() {
    if (camera.mode !== 'projector') return;
    const projector = selectedProjector();
    if (!projector) return;
    camera.pan = projector.aim.slice();
    const distance = Math.hypot(...sub(projector.aim, projector.pos));
    if (distance > 0.0001) camera.zoom = Math.max(.05, Math.min(300, (CW || primary.clientWidth || 500) * projector.throw / distance * .85));
  }
  cameraBasis = function () {
    const opposite = oppositeBasis(camera.mode);
    if (opposite) return { ...opposite, right: viewRight055(opposite.right) };
    if (camera.mode === 'projector') {
      const projector = selectedProjector();
      const basis = projector && projectorBasis(projector);
      if (basis) return { right: basis.r, up: basis.u, depth: mul(basis.f, -1) };
    }
    return baseBasis();
  };
  function perspectiveDistance(width, height) {
    if (camera.mode === 'projector') {
      const projector = selectedProjector();
      return projector ? Math.max(.001, Math.hypot(...sub(projector.aim, projector.pos))) : 0;
    }
    return camera.mode === 'orbit' && count > 1 ? Math.max(1, Math.hypot(width, height) / Math.max(.1, camera.zoom) * 1.5) : 0;
  }
  function updateView(view, state) {
    if(document.activeElement!==view.select) view.select.value = state.mode;
    const projectors = project.objects.filter(o => o.type === 'projector');
    const key = JSON.stringify(projectors.map(o => [o.id,o.name]));
    if (view.projector.dataset.key !== key) {
      view.projector.replaceChildren(...projectors.map(o => new Option(o.name,o.id)));
      view.projector.dataset.key = key;
    }
    view.projector.hidden = state.mode !== 'projector';
    if(document.activeElement!==view.projector) view.projector.value = state.projectorId || '';
  }
  function drawPreviews() {
    frame = 0;
    if (tab !== 'stage' || painting || previewClean) return;
    painting = true;
    lastPreview = performance.now();
    const original = { canvas,ctx,CW,CH,camera,hit,gizmoHit,quadDist0214 };
    try {
      engineStatus026 = () => {};
      for (const index of layoutIndices(count, expanded)) {
        if (index === active) continue;
        const view = views[index], rectangle = view.preview.getBoundingClientRect();
        if (!rectangle.width || !rectangle.height) continue;
        const dpr = Math.min(2, devicePixelRatio || 1);
        canvas = view.preview; CW = rectangle.width; CH = rectangle.height;
        const width = Math.round(CW*dpr), height = Math.round(CH*dpr);
        if (canvas.width !== width || canvas.height !== height) { canvas.width=width; canvas.height=height; }
        ctx = canvas.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
        camera = copyCamera(view.camera);
        quadDist0214 = perspectiveDistance(CW,CH);
        baseDraw();
        updateView(view, view.camera);
      }
    } finally {
      ({canvas,ctx,CW,CH,camera,hit,gizmoHit,quadDist0214}=original);
      engineStatus026=baseEngineStatus; painting=false;
    }
  }
  function queue() {
    if (frame) return;
    frame=requestAnimationFrame(function tick(now){
      if(now-lastPreview<50){frame=requestAnimationFrame(tick);return;}
      drawPreviews();
    });
  }
  draw = function () {
    if (painting || canvas !== primary) return baseDraw.apply(this, arguments);
    if (tab === 'stage') {
      quadDist0214=perspectiveDistance(CW,CH);
      const changed = JSON.stringify(views[active].camera) !== JSON.stringify(camera);
      views[active].camera=copyCamera(camera);
      updateView(views[active],camera);
      if (changed) persist();
      if (count > 1 && expanded === null) queue();
      if (pointer) persist();
    }
    return baseDraw.apply(this, arguments);
  };
  function activate(index) {
    if (index === active || !layoutIndices(count,expanded).includes(index)) return;
    const old = views[active];
    old.camera=copyCamera(camera);
    old.holder.replaceChildren(old.preview);
    active=index;
    const next=views[index];
    next.holder.replaceChildren(primary);
    camera=copyCamera(next.camera);
    for(let i=0;i<views.length;i++) views[i].section.classList.toggle('alpha-view-active',i===active);
    resize(); queue(); persist();
  }
  function layout() {
    const visible=layoutIndices(count,expanded);
    if(!visible.includes(active)) {
      const previous=expanded;expanded=null;activate(visible[0]);expanded=previous;
    }
    grid.dataset.count=String(visible.length);
    for(let index=0;index<4;index++) {
      const view=views[index];view.section.hidden=!visible.includes(index);
      view.section.classList.toggle('alpha-view-active',index===active);
      updateView(view,view.camera);
    }
    requestAnimationFrame(()=>{resize();queue();});persist();
  }
  function setCount(next) { expanded=null;count=next;layout(); }
  function persist() {
    clearTimeout(saveTimer);
    saveTimer=setTimeout(()=>{try{views[active].camera=copyCamera(camera);localStorage.setItem(storageKey,JSON.stringify({count,active,expanded,cameras:views.map(v=>v.camera)}));scope.dispatchEvent(new Event('alpha-workspace-change'));}catch{}},160);
  }
  const viewCount=document.createElement('select');
  viewCount.setAttribute('aria-label','Конфигурация 3D-видов');
  for(const [number,label] of [[1,'Один вид'],[2,'Два вида'],[4,'Четыре вида']]) viewCount.add(new Option(label,String(number)));
  viewCount.value=String(count);
  viewCount.addEventListener('change',()=>setCount(Number(viewCount.value)));
  viewbar.prepend(viewCount);
  scope.alphaViews = {
    setCount(next) { viewCount.value = String(next); setCount(next); },
    capture() {
      views[active].camera = copyCamera(camera);
      return { count, active, expanded, cameras: views.map(view => copyCamera(view.camera)) };
    },
    restore(state) {
      if (![1,2,4].includes(state?.count)) return;
      views[active].holder.replaceChildren(views[active].preview);
      count = state.count;
      expanded = Number.isInteger(state.expanded) && state.expanded >= 0 && state.expanded < count ? state.expanded : null;
      const visible = layoutIndices(count, expanded);
      active = visible.includes(state.active) ? state.active : visible[0];
      for (let index = 0; index < views.length; index++) {
        const saved = state.cameras?.[index];
        if (!validCamera(saved)) continue;
        const next = copyCamera(saved);
        if (next.mode === 'projector' && !project.objects.some(object => object.id === next.projectorId && object.type === 'projector')) {
          const projector = project.objects.find(object => object.type === 'projector');
          if (projector) next.projectorId = projector.id;
          else next.mode = 'orbit';
        }
        views[index].camera = next;
      }
      views[active].holder.replaceChildren(primary);
      camera = copyCamera(views[active].camera);
      viewCount.value = String(count);
      layout();
      draw();
    },
  };
  primary.addEventListener('wheel',persist,{passive:true});
  primary.addEventListener('pointerup',persist);
  const observer=new ResizeObserver(()=>queue());observer.observe(grid);
  const style=document.createElement('style');style.textContent=`
    body.hybrid #hyCamera {display:none!important}
    #alpha-view-grid {display:grid;flex:1;min-height:0;gap:3px;background:var(--line);grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr))}
    #alpha-view-grid[data-count="1"] {grid-template-columns:1fr;grid-template-rows:minmax(0,1fr)}
    #alpha-view-grid[data-count="2"] {grid-template-rows:minmax(0,1fr)}
    .alpha-view {display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;background:var(--bg);border:1px solid var(--line)}
    .alpha-view[hidden] {display:none!important}
    .alpha-view-active {border-color:var(--accent)}
    .alpha-view-heading {display:flex;align-items:center;gap:4px;padding:2px 6px;background:var(--panel);border-bottom:1px solid var(--line);flex-shrink:0}
    .alpha-view-heading button:last-child {margin-left:auto}
    .alpha-view-heading select[hidden] {display:none!important}
    .alpha-view-canvas {flex:1;min-height:0;display:flex;overflow:hidden;background:var(--bg)}
    .alpha-view-canvas canvas,#alpha-view-grid #viewport {width:100%;height:100%;min-height:0;flex:1;display:block;background:var(--bg)}
    body.clean-preview #alpha-view-grid {grid-template-columns:1fr;grid-template-rows:minmax(0,1fr);gap:0}
    body.clean-preview .alpha-view:not(.alpha-view-active),body.clean-preview .alpha-view-heading,body.clean-preview .alpha-floating-tool {display:none!important}
  `;document.head.append(style);
  layout();
})(typeof window !== 'undefined' ? window : globalThis);
