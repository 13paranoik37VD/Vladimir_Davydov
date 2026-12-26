/* Independent projection design and calibration simulation tools share Stage's
   existing commands and project model. Physical calibration retains its verified
   specialist workflows. */
(function (scope) {
  'use strict';
  const context = scope.alphaStageTools;
  const legacyCommands = document.querySelector('.projection025');
  const metrics = document.querySelector('.projmetrics025');
  const calibration = document.querySelector('#calibration');
  if (!context || !legacyCommands || !metrics || !calibration) return;
  const { tools, editors } = context;
  function tool(id, title, bounds) {
    const host = document.createElement('section');
    const heading = document.createElement('div');
    heading.className = 'heading';
    const label = document.createElement('span');
    label.textContent = title;
    heading.append(label);
    const body = document.createElement('div');
    body.className = 'alpha-engineering-body';
    host.append(heading, body);
    tools.register(id, host, bounds);
    return body;
  }
  function button(label, action) {
    const control = document.createElement('button');
    control.type = 'button'; control.textContent = label; control.onclick = action;
    return control;
  }
  function isOpen(id) {
    const entry = tools.tools.get(id);
    return entry?.open && !entry.minimized;
  }
  const projection = tool('projection', 'Проекция', { x: 50, y: 120, width: 410, height: 440 });
  const calibrationBody = tool('calibration', 'Калибровка', { x: Math.max(12, innerWidth - 670), y: 110, width: 650, height: 560 });
  const commands = document.createElement('div');
  commands.className = 'row alpha-projection-commands';
  commands.append(button('+ Проекторы', () => document.querySelector('#addPJ').click()));
  // Retain original command elements and their handlers rather than cloning them.
  for (const control of [...legacyCommands.querySelectorAll('button')]) {
    control.classList.remove('d3pbHidden050');
    commands.append(control);
  }
  for (const id of ['fillPJ019', 'blendPJ019', 'optimizePJ', 'batchPJ', 'allPJ019', 'normalPJ019', 'rollPJ019']) {
    const control = document.getElementById(id);
    if (control) {
      control.classList.remove('d3pbHidden050');
      if (!commands.contains(control)) commands.append(control);
    }
  }
  // The calibration menu owns Auto Blend. Keep its original click handler.
  const blend = commands.querySelector('#blendPJ019');
  if (blend) blend.classList.add('alpha-legacy-command');
  const advanced = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Групповые операции';
  advanced.append(summary);
  const batch = document.createElement('div');
  batch.className = 'row alpha-projection-commands';
  for (const id of ['batchPJ','allPJ019','normalPJ019','rollPJ019']) {
    const control = commands.querySelector('#'+id);
    if (control) batch.append(control);
  }
  advanced.append(batch);
  projection.append(commands, advanced, metrics);
  const picker = document.createElement('select');
  picker.setAttribute('aria-label', 'Проектор для параметров');
  const projectorRow = document.createElement('div');
  projectorRow.className = 'row alpha-projection-picker';
  projectorRow.append(picker, button('Параметры', () => {
    const object = project.objects.find(item => item.id === picker.value);
    if (object) editors.open(object);
  }));
  picker.onchange = () => {
    const object = project.objects.find(item => item.id === picker.value);
    if (object) { selectPJ(object); renderAll(); }
  };
  projection.append(projectorRow);
  const target = document.querySelector('#projectionTarget025');
  let metricRevision = -1, metricProject = null;
  function refreshProjection(force = false) {
    if (!isOpen('projection')) return;
    const projectors = project.objects.filter(object => object.type === 'projector');
    const selection = projectors.find(object => object.id === selected)?.id || projectors.find(object => object.id === picker.value)?.id || projectors[0]?.id;
    const signature = JSON.stringify(projectors.map(object => [object.id, object.name]));
    if (picker.dataset.signature !== signature) {
      picker.replaceChildren(...projectors.map(object => new Option(object.name, object.id)));
      picker.dataset.signature = signature;
    }
    if (selection) picker.value = selection;
    if (!force && metricRevision === revision && metricProject === project) return;
    metricRevision = revision; metricProject = project;
    const surfaces = project.objects.filter(object => ['surface', 'led', 'mask'].includes(object.type));
    target.replaceChildren(new Option('— Выбери поверхность —', ''), ...surfaces.map(object => new Option(object.name, object.id)));
    target.value = project.target || '';
    const stats = coverageStats();
    metrics.querySelector('#cov025').textContent = stats ? fmt(stats.covered, 1) + '%' : '—';
    metrics.querySelector('#over025').textContent = stats ? fmt(stats.overlap, 1) + '%' : '—';
    metrics.querySelector('#meter025').style.width = (stats?.covered || 0) + '%';
    const visible = projectors.filter(object => object.visible).length;
    metrics.querySelector('#summary025').textContent = visible + ' видимых проекторов' + (stats ? ' · ' + fmt(100 - stats.covered, 1) + '% без покрытия' : '');
    refreshOverlayButtons();
  }
  function refreshOverlayButtons() {
    for (const [control, checkbox] of [['foot025', 'coverage'], ['rays025', 'beams'], ['heat025', 'heatMap']]) {
      const button = metrics.querySelector('#' + control), input = document.getElementById(checkbox);
      button.classList.toggle('active', input.checked);
      button.setAttribute('aria-pressed', String(input.checked));
    }
  }
  for (const id of ['coverage', 'beams', 'heatMap']) document.getElementById(id).addEventListener('change', refreshOverlayButtons);
  let mode = 'raster';
  calibrationBody.append(calibration);
  context.calibrationMode = next => {
    mode = next;
    openCalibration();
  };
  calibration.classList.remove('hidden');
  let calRevision = -1, calProject = null;
  const originalCalibration = renderCalibration;
  renderCalibration = function (...args) {
    const result = originalCalibration.apply(this, args);
    calibration.classList.remove('hidden');
    calibration.querySelector('#calStage')?.remove();
    calibration.querySelector('#calFeed')?.remove();
    const title = calibration.querySelector('.feedtop h2');
    const manual = mode === 'manual';
    calibration.dataset.mode = mode;
    if (title) title.textContent = manual ? 'Ручной блендинг' : 'Коррекция растра';
    const grid = calibration.querySelector('.formgrid');
    if (grid) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = manual ? 'Края и гамма' : 'Координаты углов';
      grid.before(details);
      details.append(summary, grid);
      const caption = details.previousElementSibling;
      if (caption?.tagName === 'B') caption.remove();
      for (const cell of grid.children) {
        const input = cell.querySelector('input');
        if (input) cell.hidden = /^cal[xy]/.test(input.id) === manual;
      }
      const projector = project.objects.find(item => item.id === calPJ);
      const reset = calibration.querySelector('#calReset');
      if (reset && projector) reset.onclick = () => {
        const current = calFor(projector), defaults = defaultCal();
        const patch = manual ? {edges: defaults.edges, gamma: defaults.gamma} : {corners: defaults.corners};
        change(() => { projector.calibration = {...current, ...patch}; });
      };
      if (manual) {
        const output = calibration.querySelector('#calOutput');
        if (output) { output.style.pointerEvents = 'none'; output.previousElementSibling?.querySelector('span')?.remove(); }
      }
    }
    const auto = calibration.querySelector('#autoCal019');
    if (auto) auto.hidden = true;
    calRevision = revision; calProject = project;
    return result;
  };
  const originalRender = renderAll;
  renderAll = function (...args) {
    const result = originalRender.apply(this, args);
    refreshProjection();
    if (isOpen('calibration') && (calRevision !== revision || calProject !== project)) renderCalibration();
    return result;
  };
  const originalSwitch = switchTab;
  function openCalibration() {
    tools.open('calibration');
    renderCalibration();
  }
  switchTab = function (target) {
    if (target === 'calibration') {
      mode = 'raster';
      if (tab === 'mapping') return scope.alphaMappingDraft.leave(() => { originalSwitch('stage'); openCalibration(); });
      return openCalibration();
    }
    const result = originalSwitch(target);
    calibration.classList.remove('hidden');
    return result;
  };
  function openProjection() { tools.open('projection'); refreshProjection(true); }
  context.openProjection = openProjection;
  document.querySelector('#hySub').addEventListener('click', event => {
    const pressed = event.target.closest('button');
    if (pressed?.textContent.trim() !== 'Проекция') return;
    event.preventDefault(); event.stopImmediatePropagation(); openProjection();
  }, true);
  document.querySelector('#hyTop').addEventListener('click', event => {
    const pressed = event.target.closest('button');
    if (pressed?.textContent.trim() !== 'Калибровка') return;
    event.preventDefault(); event.stopImmediatePropagation(); switchTab('calibration');
  }, true);
  const legacyProjection = document.querySelector('.proj-tab025');
  if (legacyProjection) legacyProjection.onclick = openProjection;
  workspaceUI080.chooseCalibration = () => switchTab('calibration');
  // Style both tools with the same graphite tokens used by the object windows.
  const style = document.createElement('style');
  style.textContent = `
    .alpha-engineering-body{flex:1;min-height:0;overflow:auto;padding:8px;display:flex;flex-direction:column;gap:8px}
    .alpha-engineering-body .alpha-projection-commands{flex-wrap:wrap;gap:4px}
    .alpha-engineering-body .projmetrics025{display:block;background:var(--panel2);border:1px solid var(--line);padding:8px}
    .alpha-engineering-body .projmetrics025 .metric025{background:var(--panel);border-color:var(--line);border-radius:var(--radius-control)}
    .alpha-engineering-body .projmetrics025 .metric025 :is(b,span){color:var(--text);letter-spacing:normal}
    .alpha-engineering-body .projmetrics025 :is(.kicker,.summary025,label){color:var(--text);letter-spacing:normal}
    .alpha-engineering-body .projmetrics025 select,.alpha-engineering-body .projmetrics025 .analysis025 button{background:var(--panel);border-color:var(--line);color:var(--text)}
    .alpha-engineering-body .projmetrics025 .analysis025 button.active{border-color:var(--accent);background:var(--panel3);color:var(--text)}
    .alpha-engineering-body .alpha-projection-picker select{flex:1;min-width:100px}
    .alpha-engineering-body #calibration{display:block!important;position:static!important;flex:1;min-height:0;overflow:auto;padding:0;background:var(--panel)}
    .alpha-engineering-body #calibration .showgrid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
    .alpha-engineering-body #calibration .showpanel{min-width:0;background:var(--panel2);border-color:var(--line)}
    .alpha-engineering-body #calibration .previewcanvas{max-width:100%;height:auto}
    .alpha-engineering-body .alpha-calibration-actions{flex-wrap:wrap}
  `;
  document.head.append(style);
  if (isOpen('projection')) refreshProjection(true);
  if (isOpen('calibration')) renderCalibration();
})(typeof window !== 'undefined' ? window : globalThis);
