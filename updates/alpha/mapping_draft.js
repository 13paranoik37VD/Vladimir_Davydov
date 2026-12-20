/* Mapping changes live on copies until an explicit, single project change. */
(function (scope) {
  'use strict';
  const fields = ['contentMap', 'opacityMask022', 'mediaId', 'mediaFit', 'pxW', 'pxH'];
  const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function values(object) {
    return Object.fromEntries(fields.map(key => [key, copy(object[key])]));
  }
  class MappingDraft {
    constructor(owner) {
      this.owner = owner;
      this.entries = new Map();
      this.media = [];
      this.history = [];
      this.future = [];
    }
    object(original) {
      if (!original) return null;
      if (!this.entries.has(original.id)) {
        this.entries.set(original.id, { original, before: values(original), draft: copy(original) });
      }
      return this.entries.get(original.id).draft;
    }
    contains(object) {
      return this.entries.get(object?.id)?.draft === object;
    }
    assets() { return [...(this.owner.media || []), ...this.media]; }
    changed() {
      return this.media.length > 0 || [...this.entries.values()].some(entry => !equal(entry.before, values(entry.draft)));
    }
    snapshot() {
      return { values: new Map([...this.entries].map(([id, entry]) => [id, values(entry.draft)])), media: [...this.media] };
    }
    record() {
      this.history.push(this.snapshot());
      if (this.history.length > 25) this.history.shift();
      this.future.length = 0;
    }
    restore(state) {
      for (const [id, entry] of this.entries) {
        const saved = state.values.get(id) || entry.before;
        for (const key of fields) {
          if (saved[key] === undefined) delete entry.draft[key];
          else entry.draft[key] = copy(saved[key]);
        }
      }
      this.media = [...state.media];
    }
    step(backward) {
      const from = backward ? this.history : this.future;
      const to = backward ? this.future : this.history;
      if (!from.length) return false;
      to.push(this.snapshot());
      this.restore(from.pop());
      return true;
    }
    addMedia(assets) {
      const next = [...this.assets(), ...assets];
      if (next.length > 100 || next.reduce((n, asset) => n + asset.data.length, 0) > 32 * 1024 * 1024) {
        throw Error('Лимит медиа библиотеки. Удали ненужные файлы.');
      }
      this.media.push(...assets);
    }
    prepare(current, dimensions, valid) {
      if (current !== this.owner) throw Error('Проект изменился. Открой Mapping заново.');
      const updates = [];
      for (const { original, before, draft } of this.entries.values()) {
        const after = values(draft);
        if (equal(before, after)) continue;
        if (!current.objects.includes(original) || !equal(before, values(original)) || !equal(dimensions(original), dimensions(draft))) {
          throw Error('Объект изменился: ' + original.name + '. Отмени черновик и открой Mapping заново.');
        }
        if (!valid(draft)) throw Error('Некорректный Mapping: ' + original.name);
        updates.push({ original, after });
      }
      const media = this.assets();
      if (media.length > 100 || media.reduce((n, asset) => n + asset.data.length, 0) > 32 * 1024 * 1024) throw Error('Лимит медиа библиотеки.');
      return () => {
        for (const { original, after } of updates) {
          for (const key of fields) {
            if (after[key] === undefined) delete original[key];
            else original[key] = copy(after[key]);
          }
        }
        if (this.media.length) current.media = media;
      };
    }
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MappingDraft };
    return;
  }
  const root = document.querySelector('#mapping');
  const manager = scope.alphaStageTools?.tools;
  if (!root || !manager) return;
  const host = document.createElement('section');
  const heading = document.createElement('div');
  heading.className = 'heading';
  const title = document.createElement('span');
  title.textContent = 'Мэппинг';
  heading.append(title);
  host.append(heading, root);
  const mappingTool = manager.register('mapping', host, {
    x: Math.max(12, Math.round(innerWidth * .12)), y: 120,
    width: Math.min(1150, Math.round(innerWidth * .76)), height: Math.min(720, innerHeight - 160),
  });
  root.classList.remove('hidden');
  const maximize = document.createElement('button');
  maximize.type = 'button'; maximize.className = 'alpha-tool-control'; maximize.textContent = '↗';
  maximize.title = 'Развернуть или восстановить Mapping';
  maximize.setAttribute('aria-label', maximize.title);
  let restoredBounds = null;
  maximize.onclick = () => {
    if (restoredBounds) { manager.position(mappingTool, restoredBounds); restoredBounds = null; }
    else { restoredBounds = { ...mappingTool.bounds }; manager.position(mappingTool, { x: 0, y: 0, width: innerWidth, height: innerHeight }); }
    manager.save(mappingTool);
  };
  heading.append(maximize);
  let draft = null, mappingSelected = null, rendering = false;
  let renderedRevision = -1, renderedProject = null;
  const mappingCache = new RasterCache029(48 * 1024 * 1024);
  const originalRender = renderMapping;
  const originalPaint = mapPaint;
  const originalSwitch = switchTab;
  const originalLibrary = mediaLibrary;
  const originalUndo = undo;
  const originalRedo = redo;
  const originalClose = manager.close.bind(manager);
  const originalRenderAll = renderAll;
  const originalMediaChanged = mediaChanged;
  function isOpen() { return mappingTool.open; }
  function visible() { return isOpen() && !mappingTool.minimized && !manager.hidden; }
  function focused() { return visible() && manager.active === 'mapping'; }
  function active() {
    if (!draft || (draft.owner !== project && !draft.changed())) draft = new MappingDraft(project);
    return draft;
  }
  function eligible(object) { return mediaTarget(object) && resolution(object).every(value => value > 0); }
  function selectTarget(id) {
    if (eligible(project.objects.find(object => object.id === id))) mappingSelected = id;
  }
  function currentTarget() {
    const candidates = project.objects.filter(eligible);
    let target = candidates.find(object => object.id === mappingSelected);
    if (!target) target = candidates.find(object => object.type !== 'projector') || candidates[0];
    mappingSelected = target?.id || null;
    return target;
  }
  function inMapping(callback) {
    const previousTab = tab, previousSelected = selected, previousCache = mediaFrameCache;
    tab = 'mapping'; selected = mappingSelected; mediaFrameCache = mappingCache;
    try { return callback(); }
    finally { tab = previousTab; selected = previousSelected; mediaFrameCache = previousCache; }
  }
  mapObject = function () {
    if (!isOpen() || draft?.owner !== project) return null;
    const object = currentTarget();
    return object ? active().object(object) : null;
  };
  mapPaint = function (...args) {
    if (!visible() || draft?.owner !== project) return;
    return inMapping(() => originalPaint.apply(this, args));
  };
  function refresh() {
    mappingCache.clear();
    if (isOpen()) renderMapping();
  }
  function openMapping() {
    if (!isOpen() || !draft?.changed()) selectTarget(selected);
    active();
    manager.open('mapping');
    renderMapping();
  }
  function finishClose() {
    draft = null;
    mappingSelected = null;
    mappingCache.clear();
    originalClose('mapping');
  }
  function confirmDraft() {
    if (!draft?.changed()) return true;
    try {
      const apply = draft.prepare(project, resolution, object => {
        const list = object.contentMap || [];
        return list.length <= 256 && list.every((r, i) => mapValid(r, mediaAsset(r.assetId), ...resolution(object)) && !list.slice(0, i).some(q => mapOverlap(q, r))) &&
          (!object.mediaId || !!mediaAsset(object.mediaId)) && (!object.opacityMask022 || !!mediaAsset(object.opacityMask022.id));
      });
      draft = null;
      change(apply);
      refresh();
      say('Mapping подтверждён и применён к проекту.', 'good');
      return true;
    } catch (error) {
      say(error.message, 'warn');
      return false;
    }
  }
  function discard() {
    draft = null;
    mapRegionIndex = 0;
    mapAssetId = '';
    refresh();
    say('Черновик Mapping отменён.');
  }
  function requestLeave(leave, cancel = () => {}) {
    if (!draft?.changed()) { draft = null; leave(); return; }
    const dialog = document.querySelector('#modal');
    let accepted = false;
    modal('Несохранённый Mapping', '<p>Применить изменения черновика к проекту?</p><button id="alpha-map-discard-close" type="button">Отменить изменения и закрыть</button>', () => {
      if (!confirmDraft()) return false;
      draft = null;
      accepted = true;
      dialog.close();
      queueMicrotask(leave);
      return false;
    }, 'Подтвердить и закрыть');
    document.querySelector('#alpha-map-discard-close').onclick = () => {
      discard();
      draft = null;
      accepted = true;
      dialog.close();
      leave();
    };
    const closed = () => {
      if (dialog.open) return;
      dialog.removeEventListener('close', closed);
      if (!accepted) cancel();
    };
    dialog.addEventListener('close', closed);
  }
  function historyStep(backward, fallback) {
    if (focused() && draft?.owner === project && (draft.history.length || draft.future.length)) {
      if (draft.step(backward)) refresh();
      return;
    }
    return fallback();
  }
  undo = () => historyStep(true, originalUndo);
  redo = () => historyStep(false, originalRedo);
  document.querySelector('#undo').onclick = undo;
  document.querySelector('#redo').onclick = redo;
  manager.close = function (id) {
    if (id === 'mapping' && isOpen()) return requestLeave(finishClose);
    return originalClose(id);
  };
  switchTab = function (target) {
    if (target === 'mapping') return openMapping();
    const result = originalSwitch(target);
    root.classList.remove('hidden');
    return result;
  };
  mediaLibrary = function (...args) {
    if (focused()) return requestLeave(() => { finishClose(); originalLibrary.apply(this, args); });
    return originalLibrary.apply(this, args);
  };
  root.addEventListener('pointerdown', () => manager.focus('mapping'), true);
  document.addEventListener('pointerdown', event => {
    if (!host.contains(event.target) && !event.target.closest('.alpha-floating-tool,dialog')) {
      if (manager.active === 'mapping') { manager.active = null; host.classList.remove('alpha-tool-active'); }
    }
  }, true);
  const top = document.querySelector('#hyTop');
  const contentButton = [...(top?.querySelectorAll('button') || [])].find(control => control.textContent.trim() === 'Контент');
  if (contentButton) for (const node of contentButton.childNodes) if (node.nodeType === Node.TEXT_NODE) node.textContent = node.textContent.replace('Контент', 'Мэппинг');
  top?.addEventListener('click', event => {
    const control = event.target.closest('button');
    if (control?.textContent.trim() !== 'Мэппинг') return;
    event.preventDefault(); event.stopImmediatePropagation(); openMapping();
  }, true);
  renderAll = function (...args) {
    const result = originalRenderAll.apply(this, args);
    if (isOpen() && (renderedRevision !== revision || renderedProject !== project)) { mappingCache.clear(); renderMapping(); }
    return result;
  };
  mediaChanged = function (...args) {
    const result = originalMediaChanged.apply(this, args);
    if (visible() && !rendering && !mapDrag) mapPaint();
    return result;
  };
  const picker = document.createElement('input');
  picker.type = 'file'; picker.accept = 'image/png,.png'; picker.multiple = true; picker.hidden = true;
  document.body.append(picker);
  let importDraft = null, importObject = null;
  picker.onchange = async () => {
    const session = importDraft, object = importObject, files = [...picker.files];
    picker.value = '';
    if (!files.length || !session) return;
    try {
      const assets = [];
      for (const file of files) assets.push(await readMedia(file));
      if (draft !== session || project !== session.owner || !isOpen()) throw Error('Редактор Mapping закрыт.');
      session.record();
      session.addMedia(assets);
      if (object) {
        object.mediaId = assets[0].id;
        object.mediaFit = 'native';
        if (object.type === 'model' && (!object.pxW || !object.pxH)) {
          object.pxW = assets[0].w; object.pxH = assets[0].h;
        }
      }
      mapAssetId = assets[0].id;
      refresh();
      say('PNG добавлены в черновик Mapping.', 'good');
    } catch (error) { say(error.message, 'warn'); }
  };
  // Keep the draft associated with its original project until the user decides.
  const previousHome = openHome300;
  openHome300 = function (...args) {
    if (!draft?.changed()) return previousHome.apply(this, args);
    if (document.querySelector('#modal').open) return;
    return new Promise(resolve => requestLeave(() => {
      manager.close('mapping');
      Promise.resolve(previousHome.apply(this, args)).then(resolve, () => resolve(false));
    }, () => resolve(false)));
  };
  const previousNativeSave = scope.d3pbNativeSave051;
  scope.d3pbNativeSave051 = async function () {
    scope.alphaNumeric?.finish();
    if (!draft?.changed()) return previousNativeSave();
    if (!scope.d3pbNativeCanQuit051?.()) return false;
    const accepted = await new Promise(resolve => requestLeave(() => resolve(true), () => resolve(false)));
    return accepted ? previousNativeSave() : 'cancelled';
  };
  scope.alphaMappingDraft = {
    hasChanges: () => !!draft?.changed(),
    leave: callback => requestLeave(() => { finishClose(); callback(); }),
    isOpen, focused, select: selectTarget,
    assets: () => active().assets(),
    asset: id => draft?.owner === project ? draft.media.find(asset => asset.id === id) : undefined,
    contains: object => draft?.owner === project && draft.contains(object),
    regions(object, list) {
      const session = active();
      if (!session.contains(object)) throw Error('Черновик Mapping изменился.');
      const target = object;
      session.record();
      if (list === undefined) delete target.contentMap;
      else target.contentMap = copy(list);
      refresh();
    },
    route(groups) {
      const session = active();
      session.record();
      for (const [object, list] of groups) session.object(object).contentMap = copy(list);
      refresh();
    },
    mask(object, asset, alreadyExists) {
      const session = active();
      if (!session.contains(object)) throw Error('Черновик Mapping изменился.');
      session.record();
      if (!alreadyExists) session.addMedia([asset]);
      object.opacityMask022 = { id: asset.id, mode: 'white' };
      refresh();
    },
    removeMask(object) {
      const session = active();
      if (!session.contains(object)) throw Error('Черновик Mapping изменился.');
      session.record();
      delete object.opacityMask022;
      refresh();
    },
    atlas(object, asset, mask, added) {
      const session = active();
      if (!session.contains(object)) throw Error('Черновик Mapping изменился.');
      session.record();
      session.addMedia(added);
      object.mediaId = asset.id;
      object.mediaFit = 'stretch';
      delete object.contentMap;
      if (mask) object.opacityMask022 = { id: mask.id, mode: 'white' };
      refresh();
    },
    outside(object, action) {
      if (!draft?.contains(object)) return action(object);
      const original = project.objects.find(item => item.id === object.id);
      return requestLeave(() => { finishClose(); originalSwitch('stage'); action(original); });
    },
    pick(object) { importDraft = active(); importObject = object; picker.click(); },
  };
  renderMapping = function (...args) {
    if (!isOpen() || rendering) return;
    rendering = true;
    try {
      active();
      if (draft.owner !== project) {
        root.replaceChildren();
        const warning = document.createElement('p');
        warning.textContent = 'Проект изменился. Черновик сохранён в памяти. Отмени его, чтобы продолжить редактирование.';
        const cancel = document.createElement('button');
        cancel.textContent = 'Отменить изменения'; cancel.onclick = discard;
        root.append(warning, cancel);
        return;
      }
      currentTarget();
      inMapping(() => originalRender.apply(this, args));
      renderedRevision = revision; renderedProject = project;
      const bar = root.querySelector('.feedtop');
      if (!bar) return;
      const close = root.querySelector('#mapGoStage');
      if (close) { close.textContent = 'Закрыть'; close.onclick = () => manager.close('mapping'); }
      const controls = document.createElement('div');
      controls.className = 'row alpha-mapping-draft';
      const label = document.createElement('strong');
      label.textContent = draft.changed() ? 'Черновик · есть изменения' : 'Черновик · без изменений';
      const apply = document.createElement('button');
      apply.textContent = 'Подтвердить'; apply.className = 'primary'; apply.disabled = !draft.changed(); apply.onclick = confirmDraft;
      const cancel = document.createElement('button');
      cancel.textContent = 'Отменить изменения'; cancel.disabled = !draft.changed(); cancel.onclick = discard;
      controls.append(label, apply, cancel);
      const library = document.createElement('button');
      library.textContent = 'Библиотека PNG'; library.onclick = () => mediaLibrary();
      const layers = document.createElement('button');
      layers.textContent = 'Слои'; layers.onclick = () => originalSwitch('layers');
      controls.append(library, layers);
      bar.after(controls);
    } finally { rendering = false; }
  };
  const style = document.createElement('style');
  style.textContent = `
    body.hybrid .alpha-floating-tool[data-alpha-tool="mapping"] #mapping{display:flex!important;position:static!important;flex:1;min-height:0;overflow:auto;flex-direction:column;padding:8px;gap:6px;background:var(--bg)}
    .alpha-floating-tool[data-alpha-tool="mapping"] #mapping > *{flex-shrink:0}
    .alpha-floating-tool[data-alpha-tool="mapping"] .mapviews{grid-template-columns:repeat(2,minmax(0,1fr));height:clamp(210px,40vh,380px);min-height:210px;gap:6px}
    .alpha-floating-tool[data-alpha-tool="mapping"] .mapviews section{display:flex;flex-direction:column;min-height:0;overflow:hidden;background:var(--panel);border-color:var(--line)}
    .alpha-floating-tool[data-alpha-tool="mapping"] .mapscroll{flex:1;min-height:0;max-height:none;overflow:auto;background:var(--bg)}
    .alpha-floating-tool[data-alpha-tool="mapping"] .mapscroll canvas{margin:auto}
    .alpha-floating-tool[data-alpha-tool="mapping"] .mapbottom{display:grid!important;grid-template-columns:minmax(140px,1fr) minmax(240px,2fr);gap:6px}
    .alpha-floating-tool[data-alpha-tool="mapping"] .mapbottom > :is(.maplist,.mapprops){grid-column:auto;grid-row:auto;min-width:0}
    .alpha-floating-tool[data-alpha-tool="mapping"] .maplist,.alpha-floating-tool[data-alpha-tool="mapping"] .mapprops,.alpha-floating-tool[data-alpha-tool="mapping"] .transform023{background:var(--panel);border-color:var(--line)}
    .alpha-floating-tool[data-alpha-tool="mapping"] .maptools,.alpha-floating-tool[data-alpha-tool="mapping"] .mapbar,.alpha-mapping-draft{flex-wrap:wrap}
  `;
  document.head.append(style);
  if (isOpen()) { active(); renderMapping(); }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && focused() && !event.defaultPrevented && !mapDrag && !document.querySelector('#modal').open && !event.target.closest?.('input,textarea,select')) manager.close('mapping');
  });
  scope.addEventListener('beforeunload', event => {
    if (draft?.changed()) { event.preventDefault(); event.returnValue = ''; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
