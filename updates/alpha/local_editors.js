/* The legacy local parameter forms share one dialogue surface. Place that
   surface in the same window manager as the independent primary editors. */
(function (scope) {
  'use strict';
  const manager = scope.alphaStageTools?.tools;
  const dialog = document.querySelector('#modal');
  if (!manager || !dialog || typeof dialog.show !== 'function') return;

  const id = 'local-editor';
  const localTitles = /^(?:Clip Inspector|Timeline settings|Transport name|Layer region|Media Library|Multi-screen (?:Mapping|content mapping)|Mesh Warp|UV Mapping Studio|Generate Mask|PNG opacity mask|Auto Fill|Auto Blend|Auto Projection Optimizer|Результат оптимизации|Массовое редактирование|Создать проекторы|Модель и объектив|Projector targets|Цель проектора|Projection Studio · Photometry|Projection Study · 3D|Покрытие 3D|Растр 3D|Equipment Manager|Snap \/ Привязка|Show Control · MIDI \/ MTC|Поворот группы|Трансформация выделения|Группа объектов|LED · |Surface · Cube|Add Surface|Импорт OBJ · геометрия|Масштаб PNG по кабинетам|Диагностика OBJ|Camera views|Save virtual camera)/;
  const mappingTitles = /^(?:Multi-screen (?:Mapping|content mapping)|Mesh Warp|UV Mapping Studio|Generate Mask|PNG opacity mask)/;
  const stagePlanningTitles = /^(?:Auto Fill|Auto Blend|Auto Projection Optimizer|Результат оптимизации|Массовое редактирование|Projector targets|Цель проектора|Поворот группы|Трансформация выделения|Группа объектов)/;
  const anchor = document.createComment('alpha local editor dialog');
  dialog.before(anchor);
  const host = document.createElement('section');
  const heading = document.createElement('div'); heading.className = 'heading';
  const caption = document.createElement('span'); heading.append(caption); host.append(heading);
  host.className = 'alpha-local-editor';
  const tool = manager.register(id, host, { x: 90, y: 145, width: Math.min(780, innerWidth - 80), height: Math.min(640, innerHeight - 170) });
  tool.open = false; host.hidden = true; manager.save(tool);

  const originalModal = modal;
  const originalClose = manager.close.bind(manager);
  const originalCapture = manager.capture.bind(manager);
  const originalRestore = manager.restore.bind(manager);
  let context = null;

  function release() {
    if (!context) return;
    context = null;
    dialog.classList.remove('alpha-inline-dialog');
    anchor.after(dialog);
    originalClose(id);
  }
  function closeForm() {
    if (!context) return;
    if (dialog.open) dialog.close();
    release();
  }
  manager.close = function (key) {
    if (key === id) { closeForm(); return; }
    if (context?.mapping === key) closeForm();
    return originalClose(key);
  };
  manager.capture = function () {
    const snapshot = originalCapture();
    delete snapshot.tools[id];
    if (snapshot.active === id) snapshot.active = context?.mapping || null;
    return snapshot;
  };
  manager.restore = function (...args) {
    closeForm();
    return originalRestore(...args);
  };
  dialog.addEventListener('close', () => { if (!dialog.open) release(); });

  function activateMapping() {
    if (context?.mapping) scope.alphaMappingDraft?.activateForForm(context.mapping);
  }
  for (const type of ['pointerdown', 'focusin', 'input', 'change', 'click']) {
    dialog.addEventListener(type, activateMapping, true);
  }
  scope.addEventListener('keydown', event => {
    if (!context || event.key !== 'Escape' || event.defaultPrevented || !dialog.contains(event.target)) return;
    event.preventDefault(); event.stopImmediatePropagation(); closeForm();
  }, true);

  modal = function (title, html, action, confirmText) {
    const floating = localTitles.test(String(title));
    if (!floating) {
      if (context) closeForm();
      return originalModal.apply(this, arguments);
    }
    if (dialog.open) dialog.close();
    release();
    const entry = {
      owner: project, revision,
      mapping: mappingTitles.test(String(title)) ? scope.alphaMappingDraft?.formContext() : null,
      planning: stagePlanningTitles.test(String(title)),
    };
    context = entry;
    caption.textContent = String(title);
    host.append(dialog);
    dialog.classList.add('alpha-inline-dialog');
    manager.open(id);
    const nativeShowModal = dialog.showModal;
    // Keep the legacy modal API (open, close, DOM IDs and close events), but use
    // the nonmodal native HTML dialogue mode for normal local editing.
    dialog.showModal = () => dialog.show();
    const guarded = typeof action === 'function' ? function (...args) {
      if (project !== entry.owner || entry.planning && revision !== entry.revision) throw Error('Проект изменился. Открой редактор заново.');
      activateMapping();
      return action.apply(this, args);
    } : action;
    try { return originalModal.call(this, title, html, guarded, confirmText); }
    finally { dialog.showModal = nativeShowModal; }
  };
  scope.alphaLegacyDialog = {
    isFloating: value => Boolean(context && dialog.open && (!value || value === dialog)),
    blocksScene(event) { return [...document.querySelectorAll('dialog[open]')].some(item => item !== dialog || !context || dialog.contains(event?.target)); },
    close: closeForm,
  };
  const style = document.createElement('style'); style.textContent = `
    body.hybrid .alpha-local-editor .alpha-inline-dialog[open]{display:flex!important;position:static!important;inset:auto!important;margin:0!important;width:100%!important;max-width:none!important;height:100%!important;max-height:none!important;min-height:0;min-width:0;flex:1;flex-direction:column;overflow:hidden;padding:8px;box-shadow:none;background:var(--panel);border:0;border-radius:0}
    .alpha-local-editor:has(#uvCanvas0514) #modal > .row:last-child{display:none!important}
    .alpha-uv-preview section{min-width:0;display:flex;flex-direction:column;align-items:center}
    .alpha-uv-preview canvas{width:auto!important;max-width:100%;max-height:48vh;height:auto!important}
    .alpha-uv-preview + .row summary{cursor:pointer;padding:4px}
    .alpha-local-editor .alpha-inline-dialog::backdrop{display:none}
    .alpha-local-editor .alpha-inline-dialog #modalTitle,.alpha-local-editor .alpha-inline-dialog .d3pbCloseBar050{display:none!important}
    .alpha-local-editor .alpha-inline-dialog #modalBody{flex:1;min-height:0;min-width:0;overflow:auto;max-height:none!important}
    .alpha-local-editor .alpha-inline-dialog #modalError010{flex-shrink:0;max-height:90px;overflow:auto}
    .alpha-local-editor .alpha-inline-dialog > .row:last-child{flex-shrink:0;margin-top:6px!important;padding-top:6px;border-top:1px solid var(--line)}
  `; document.head.append(style);
})(typeof window !== 'undefined' ? window : globalThis);
