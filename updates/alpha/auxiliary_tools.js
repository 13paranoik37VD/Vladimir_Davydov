/* Keep the existing composition and scene-check renderers alongside Stage. */
(function (scope) {
  'use strict';
  const manager = scope.alphaStageTools?.tools;
  const layerRoot = document.querySelector('#layers'), checkRoot = document.querySelector('#check');
  if (!manager || !layerRoot || !checkRoot) return;
  function tool(id, title, root, bounds) {
    const host = document.createElement('section');
    const heading = document.createElement('div'); heading.className = 'heading';
    const label = document.createElement('span'); label.textContent = title; heading.append(label);
    host.append(heading, root); root.classList.add('alpha-auxiliary-body'); root.classList.remove('hidden');
    return manager.register(id, host, bounds);
  }
  const layers = tool('layers', 'Слои / композиция', layerRoot, { x: 70, y: 120, width: Math.min(780, innerWidth - 80), height: Math.min(600, innerHeight - 160) });
  const check = tool('check', 'Проверка сцены', checkRoot, { x: 120, y: 145, width: Math.min(640, innerWidth - 80), height: Math.min(600, innerHeight - 160) });
  const originalRender = renderLayers, originalPaint = paintLayerPreview, originalRenderAll = renderAll, originalMediaChanged = mediaChanged, originalSwitch = switchTab;
  let targetId = null, rendering = false, renderedRevision = -1, renderedProject = null;
  let layerDrag = null, suppressClick = false;
  function dragRow(event) {
    const row = layerRoot.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest('[data-layer]');
    return row && layerRoot.contains(row) ? row : null;
  }
  function clearLayerDrag() {
    for (const row of layerRoot.querySelectorAll('.mapping039-dragover')) row.classList.remove('mapping039-dragover');
    layerDrag = null;
  }
  layerRoot.addEventListener('pointerdown', event => {
    const row = event.target.closest('[data-layer]'), object = target();
    if (event.button !== 0 || !row || !object || scope.alphaObjectSelection?.locked(object)) return;
    event.preventDefault();
    layerDrag = { pointer: event.pointerId, id: row.dataset.layer, object, revision, x: event.clientX, y: event.clientY, moved: false };
    row.setPointerCapture(event.pointerId);
  }, true);
  layerRoot.addEventListener('pointermove', event => {
    if (layerDrag?.pointer !== event.pointerId) return;
    if (!layerDrag.moved && Math.hypot(event.clientX - layerDrag.x, event.clientY - layerDrag.y) < 5) return;
    layerDrag.moved = true; event.preventDefault();
    for (const row of layerRoot.querySelectorAll('.mapping039-dragover')) row.classList.remove('mapping039-dragover');
    dragRow(event)?.classList.add('mapping039-dragover');
  }, true);
  layerRoot.addEventListener('pointerup', event => {
    const drag = layerDrag;
    if (!drag || drag.pointer !== event.pointerId) return;
    const row = dragRow(event); clearLayerDrag();
    if (!drag.moved) {
      if (row?.dataset.layer === drag.id) row.click();
      suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);
      return;
    }
    event.preventDefault(); event.stopImmediatePropagation();
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);
    if (!row || drag.object !== target() || drag.revision !== revision || scope.alphaObjectSelection?.locked(drag.object)) return;
    const list = layerList(drag.object).slice(), from = list.findIndex(item => item.id === drag.id), to = list.findIndex(item => item.id === row.dataset.layer);
    if (from < 0 || to < 0 || from === to) return;
    const [item] = list.splice(from, 1); list.splice(to, 0, item);
    activeLayer = drag.id; change(() => drag.object.previewLayers = list);
  }, true);
  for (const type of ['pointercancel', 'lostpointercapture']) layerRoot.addEventListener(type, clearLayerDrag, true);
  layerRoot.addEventListener('click', event => { if (suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);
  function target() {
    const choices = showTargets();
    const object = choices.find(item => item.id === targetId) || choices[0];
    targetId = object?.id || null;
    layers.layerTarget = targetId;
    return object;
  }
  function selectTarget(id) {
    if (!showTargets().some(item => item.id === id)) return;
    targetId = id; layers.layerTarget = id; activeLayer = '';
    manager.save(layers);
  }
  function inLayers(callback) {
    const previousTab = tab, previousSelected = selected;
    selected = target()?.id || null; tab = 'layers';
    try { return callback(); }
    finally { selected = previousSelected; tab = previousTab; }
  }
  paintLayerPreview = function (...args) {
    if (!layers.open || layers.minimized || manager.hidden) return;
    return inLayers(() => originalPaint.apply(this, args));
  };
  renderLayers = function (...args) {
    if (!layers.open || rendering) return;
    rendering = true;
    try {
      const object = target();
      inLayers(() => originalRender.apply(this, args));
      renderedRevision = revision; renderedProject = project;
      const picker = layerRoot.querySelector('#layerTarget');
      if (picker) picker.onchange = event => { selectTarget(event.target.value); renderLayers(); };
      const multi = layerRoot.querySelector('#layerMulti');
      if (multi) multi.onclick = () => { scope.alphaMappingDraft.openFor(object?.id); multiScreenMap(); };
      const title = layerRoot.querySelector('.feedtop h2');
      if (title) title.textContent = 'Композиция';
      for (const row of layerRoot.querySelectorAll('[data-layer]')) row.draggable = false;
      if (scope.alphaObjectSelection?.locked(object)) {
        const warning = document.createElement('p'); warning.className = 'note'; warning.textContent = 'Объект заблокирован · предварительный просмотр доступен';
        layerRoot.querySelector('.feedtop')?.after(warning);
        for (const control of layerRoot.querySelectorAll('button,input,select')) if (!control.matches('#layerTarget,#layerImport,[data-layer]')) control.disabled = true;
      }
    } finally { rendering = false; }
  };
  renderAll = function (...args) {
    const result = originalRenderAll.apply(this, args);
    if (layers.open && (renderedRevision !== revision || renderedProject !== project)) renderLayers();
    return result;
  };
  mediaChanged = function (...args) {
    const result = originalMediaChanged.apply(this, args); if (layers.open && !rendering) paintLayerPreview(); return result;
  };
  switchTab = function (next) {
    if (next === 'layers') {
      if (showTargets().some(item => item.id === selected)) selectTarget(selected);
      manager.open('layers'); renderLayers(); return;
    }
    if (next === 'check') { manager.open('check'); renderChecks(); return; }
    const result = originalSwitch.apply(this, arguments);
    layerRoot.classList.remove('hidden'); checkRoot.classList.remove('hidden');
    return result;
  };
  scope.alphaAuxiliary = {
    restore(snapshot) {
      const value = snapshot.tools?.layers;
      if (value?.layerTarget) selectTarget(value.layerTarget);
      renderedRevision = -1;
    },
  };
  const style = document.createElement('style'); style.textContent = `
    body.hybrid .alpha-floating-tool .alpha-auxiliary-body {display:flex!important;position:static!important;flex:1;min-height:0;flex-direction:column;overflow:auto;gap:6px;padding:8px;background:var(--panel)}
    .alpha-auxiliary-body > *{flex-shrink:0}
    .alpha-auxiliary-body .showgrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .alpha-auxiliary-body .showpanel{min-width:0;background:var(--panel);border-color:var(--line)}
    .alpha-auxiliary-body .previewcanvas{max-width:100%;height:auto}
    .alpha-auxiliary-body [data-layer]{cursor:grab;user-select:none;touch-action:none}
  `; document.head.append(style);
  if (layers.open) renderLayers();
  if (check.open) renderChecks();
})(typeof window !== 'undefined' ? window : globalThis);
