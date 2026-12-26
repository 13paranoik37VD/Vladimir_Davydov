/* Mapping changes live on copies until an explicit, single project change. */
(function (scope) {
  'use strict';
  const fields = ['contentMap', 'opacityMask022', 'mediaId', 'mediaFit', 'pxW', 'pxH'];
  const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function values(object) {
    return Object.fromEntries(fields.map(key => [key, copy(object[key])]));
  }
  // UV atlases depend on polygon topology and UV coordinates, not only raster size.
  const modelGeometry = object => object.type === 'model' ? JSON.stringify([object.vertices, object.faces, object.uvs, object.hasUV, object.mapped]) : null;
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
        this.entries.set(original.id, { original, before: values(original), geometry: modelGeometry(original), draft: copy(original) });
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
      for (const { original, before, geometry, draft } of this.entries.values()) {
        const after = values(draft);
        if (equal(before, after)) continue;
        const previousSize = dimensions(original), nextSize = dimensions(draft);
        const initializesModel = original.type === 'model' && previousSize.some(value => value <= 0) && nextSize.every(value => Number.isInteger(value) && value > 0);
        if (!current.objects.includes(original) || !equal(before, values(original)) || geometry !== modelGeometry(original) || (!equal(previousSize, nextSize) && !initializesModel)) {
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
  const primaryRoot = document.querySelector('#mapping');
  const manager = scope.alphaStageTools?.tools;
  if (!primaryRoot || !manager) return;
  const contexts = new Map();
  let current = null, sequence = 0;
  const originalRender = renderMapping;
  const originalPaint = mapPaint;
  const originalSwitch = switchTab;
  const originalLibrary = mediaLibrary;
  const originalUndo = undo;
  const originalRedo = redo;
  const originalClose = manager.close.bind(manager);
  const originalCloseAll = manager.closeAll.bind(manager);
  const originalFocus = manager.focus.bind(manager);
  const originalRenderAll = renderAll;
  const originalMediaChanged = mediaChanged;
  const isMapping = id => id === 'mapping' || id.startsWith('mapping:');
  function eligible(object) { return mediaTarget(object) && (object.type === 'model' || resolution(object).every(value => value > 0)); }
  function ready(object) { return object && resolution(object).every(value => value > 0); }
  function initialize(object, asset) {
    if (object.type === 'model' && !ready(object) && asset) { object.pxW = asset.w; object.pxH = asset.h; }
  }
  function contextId() { return 'mapping:' + encodeURIComponent(project.projectId300) + ':' + uid(); }
  function validContext(id) { return id === 'mapping' || id.startsWith('mapping:' + encodeURIComponent(project.projectId300) + ':'); }
  function contextNodes(entry) { return [entry.root, ...entry.root.querySelectorAll('[id]')]; }
  function deactivate(entry) {
    for (const node of contextNodes(entry)) {
      if (!node.id) continue;
      if (!node.dataset.alphaMappingId) node.dataset.alphaMappingId = node.id;
      node.id = entry.prefix + node.dataset.alphaMappingId;
    }
  }
  function activate(entry, interactive = false) {
    if (!entry || entry === current) return;
    if (current) {
      if (interactive) scope.alphaNumeric?.finish();
      current.state = { asset: mapAssetId, region: mapRegionIndex, tool: mapTool, zoom: mapZoom, side: snapMapSide, drag: interactive ? null : mapDrag };
      deactivate(current);
    }
    for (const node of contextNodes(entry)) {
      if (!node.dataset.alphaMappingId) continue;
      node.id = node.dataset.alphaMappingId;
      delete node.dataset.alphaMappingId;
    }
    const state = entry.state;
    mapAssetId = state.asset; mapRegionIndex = state.region; mapTool = state.tool; mapZoom = state.zoom; snapMapSide = state.side; mapDrag = state.drag || null;
    current = entry;
  }
  function withContext(entry, callback) {
    const previous = current;
    activate(entry);
    try { return callback(); }
    finally { if (previous && previous !== entry && contexts.has(previous.id)) activate(previous); }
  }
  function createContext(id, target = null) {
    if (contexts.has(id)) return contexts.get(id);
    const number = ++sequence;
    const root = id === 'mapping' ? primaryRoot : document.createElement('div');
    root.id = 'mapping'; root.classList.add('alpha-mapping-root'); root.classList.remove('hidden');
    const host = document.createElement('section');
    const heading = document.createElement('div'); heading.className = 'heading';
    const title = document.createElement('span'); title.textContent = id === 'mapping' ? 'Мэппинг' : 'Мэппинг · ' + number;
    heading.append(title); host.append(heading, root);
    const entry = {
      id, projectId: id === 'mapping' ? null : project.projectId300, prefix: 'alpha-map-' + number + '-', root, host, title,
      target, draft: null, renderRevision: -1, renderProject: null, rendering: false,
      cache: new RasterCache029(48 * 1024 * 1024), state: { asset: '', region: 0, tool: 'move', zoom: 1, side: 'dst' },
    };
    contexts.set(id, entry);
    if (current) deactivate(entry); else current = entry;
    entry.tool = manager.register(id, host, {
      x: Math.max(12, Math.round(innerWidth * .12) + (number - 1) * 28), y: 120 + (number - 1) * 28,
      width: Math.min(1150, Math.round(innerWidth * .76)), height: Math.min(720, innerHeight - 160),
    });
    entry.tool.mappingTarget = target;
    const maximize = document.createElement('button');
    maximize.type = 'button'; maximize.className = 'alpha-tool-control'; maximize.textContent = '↗'; maximize.title = 'Развернуть или восстановить Mapping'; maximize.setAttribute('aria-label', maximize.title);
    maximize.onclick = () => {
      if (entry.restoredBounds) { manager.position(entry.tool, entry.restoredBounds); entry.restoredBounds = null; }
      else { entry.restoredBounds = { ...entry.tool.bounds }; manager.position(entry.tool, { x: 0, y: 0, width: innerWidth, height: innerHeight }); }
      manager.save(entry.tool);
    };
    heading.append(maximize);
    const interact = () => { if (entry.tool.open) manager.focus(id); };
    for (const type of ['pointerdown', 'focusin', 'wheel', 'click', 'change', 'input']) root.addEventListener(type, interact, true);
    entry.resizeObserver = new ResizeObserver(() => { if (visible(entry) && !mapDrag) withContext(entry, () => mapPaint()); });
    entry.resizeObserver.observe(host);
    return entry;
  }
  const primary = createContext('mapping');
  manager.focus = function (id) {
    const entry = contexts.get(id);
    if (entry?.tool?.open) activate(entry, true);
    return originalFocus(id);
  };
  function isOpen(entry = current) { return !!entry?.tool.open; }
  function visible(entry = current) { return isOpen(entry) && !entry.tool.minimized && !manager.hidden; }
  function focused() { return visible() && manager.active === current.id; }
  function hasChanges(id) { return id === undefined ? [...contexts.values()].some(entry => entry.draft?.changed()) : !!contexts.get(id)?.draft?.changed(); }
  function active(entry = current) {
    if (!entry.draft || (entry.draft.owner !== project && !entry.draft.changed())) entry.draft = new MappingDraft(project);
    return entry.draft;
  }
  function selectTarget(id, entry = current) {
    if (eligible(project.objects.find(object => object.id === id))) {
      entry.target = id; entry.tool.mappingTarget = id; manager.save(entry.tool);
    }
  }
  function currentTarget(entry = current) {
    const candidates = project.objects.filter(eligible);
    let target = candidates.find(object => object.id === entry.target);
    if (!target) target = candidates.find(object => object.type !== 'projector') || candidates[0];
    entry.target = target?.id || null;
    entry.tool.mappingTarget = entry.target;
    return target;
  }
  function inMapping(entry, callback) {
    const previousTab = tab, previousSelected = selected, previousCache = mediaFrameCache;
    tab = 'mapping'; selected = entry.target; mediaFrameCache = entry.cache;
    try { return callback(); }
    finally { tab = previousTab; selected = previousSelected; mediaFrameCache = previousCache; }
  }
  mapObject = function () {
    if (!isOpen() || current.draft?.owner !== project) return null;
    const object = currentTarget();
    return object ? active().object(object) : null;
  };
  mapPaint = function (...args) {
    if (!visible() || current.draft?.owner !== project || !ready(mapObject())) return;
    return inMapping(current, () => originalPaint.apply(this, args));
  };
  function refresh(entry = current) {
    entry.cache.clear();
    if (isOpen(entry)) renderContext(entry);
  }
  function openMapping(entry = primary) {
    if (!isOpen(entry) || !entry.draft?.changed()) selectTarget(selected, entry);
    if (entry.draft?.owner !== project && !entry.draft?.changed()) entry.draft = null;
    active(entry);
    manager.open(entry.id);
    activate(entry);
    renderContext(entry);
  }
  function newMapping(target = current?.target) {
    const entry = createContext(contextId(), target);
    active(entry); manager.open(entry.id); activate(entry); renderContext(entry);
    return entry;
  }
  function finishClose(entry) {
    entry.draft = null; entry.target = null; entry.tool.mappingTarget = null; entry.cache.clear();
    scope.alphaDetached?.dock(entry.id);
    originalClose(entry.id);
    if (entry !== primary) {
      if (current === entry) activate(primary);
      entry.resizeObserver?.disconnect();
      manager.unregister(entry.id, true);
      contexts.delete(entry.id);
    }
  }
  function confirmDraft(entry = current) {
    return withContext(entry, () => {
      if (!entry.draft?.changed()) return true;
      try {
        const apply = entry.draft.prepare(project, resolution, object => {
          const original = project.objects.find(item => item.id === object.id);
          if (scope.alphaObjectSelection?.locked(original)) throw Error('Объект заблокирован: ' + original.name);
          const list = object.contentMap || [];
          return list.length <= 256 && list.every((r, i) => mapValid(r, mediaAsset(r.assetId), ...resolution(object)) && !list.slice(0, i).some(q => mapOverlap(q, r))) &&
            (!object.mediaId || !!mediaAsset(object.mediaId)) && (!object.opacityMask022 || !!mediaAsset(object.opacityMask022.id));
        });
        entry.draft = null;
        change(apply);
        refresh(entry);
        say('Mapping подтверждён и применён к проекту.', 'good');
        return true;
      } catch (error) { say(error.message, 'warn'); return false; }
    });
  }
  function discard(entry = current) {
    withContext(entry, () => {
      entry.draft = null; mapRegionIndex = 0; mapAssetId = '';
      refresh(entry); say('Черновик Mapping отменён.');
    });
  }
  function requestLeave(entry, leave, cancel = () => {}) {
    if (!entry.draft?.changed()) { entry.draft = null; leave(); return; }
    const dialog = document.querySelector('#modal');
    let accepted = false;
    manager.focus(entry.id);
    modal('Несохранённый Mapping', '<p>' + safe(entry.title.textContent) + ' · Применить изменения черновика к проекту?</p><button id="alpha-map-discard-close" type="button">Отменить изменения и закрыть</button>', () => {
      if (!confirmDraft(entry)) return false;
      entry.draft = null; accepted = true; dialog.close(); queueMicrotask(leave); return false;
    }, 'Подтвердить и закрыть');
    document.querySelector('#alpha-map-discard-close').onclick = () => {
      discard(entry); entry.draft = null; accepted = true; dialog.close(); queueMicrotask(leave);
    };
    const closed = () => {
      if (dialog.open) return;
      dialog.removeEventListener('close', closed);
      if (!accepted) cancel();
    };
    dialog.addEventListener('close', closed);
  }
  function resolveChanges(entries, close = false) {
    const pending = entries.filter(entry => entry.draft?.changed());
    return new Promise(resolve => {
      function next() {
        const entry = pending.shift();
        if (!entry) { resolve(true); return; }
        requestLeave(entry, () => { if (close) finishClose(entry); next(); }, () => resolve(false));
      }
      next();
    });
  }
  function historyStep(backward, fallback) {
    if (focused() && current.draft?.owner === project && (current.draft.history.length || current.draft.future.length)) {
      if (current.draft.step(backward)) refresh(current);
      return;
    }
    return fallback();
  }
  undo = () => historyStep(true, originalUndo); redo = () => historyStep(false, originalRedo);
  document.querySelector('#undo').onclick = undo; document.querySelector('#redo').onclick = redo;
  manager.close = function (id) {
    const entry = contexts.get(id);
    if (entry && isOpen(entry)) return requestLeave(entry, () => finishClose(entry));
    return originalClose(id);
  };
  manager.closeAll = function () {
    const entries = [...contexts.values()];
    if (!hasChanges()) return originalCloseAll();
    return resolveChanges(entries).then(accepted => { if (accepted) originalCloseAll(); });
  };
  switchTab = function (target) {
    if (target === 'mapping') return openMapping();
    const result = originalSwitch(target);
    for (const entry of contexts.values()) entry.root.classList.remove('hidden');
    return result;
  };
  mediaLibrary = function (...args) {
    if (focused()) { const entry = current; return requestLeave(entry, () => { finishClose(entry); originalLibrary.apply(this, args); }); }
    return originalLibrary.apply(this, args);
  };
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.alpha-floating-tool,dialog') && manager.active && isMapping(manager.active)) {
      manager.active = null;
      for (const entry of contexts.values()) entry.host.classList.remove('alpha-tool-active');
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
  function renderAllMappings() {
    for (const entry of [...contexts.values()]) {
      if (entry.projectId && entry.projectId !== project.projectId300 && !entry.draft?.changed()) { finishClose(entry); continue; }
      if (isOpen(entry) && (entry.renderRevision !== revision || entry.renderProject !== project)) {
        if (!entry.draft?.changed()) entry.draft = null;
        entry.cache.clear(); renderContext(entry);
      }
    }
  }
  renderAll = function (...args) {
    const result = originalRenderAll.apply(this, args); renderAllMappings(); return result;
  };
  mediaChanged = function (...args) {
    const result = originalMediaChanged.apply(this, args);
    if (!mapDrag) for (const entry of contexts.values()) if (visible(entry) && !entry.rendering) withContext(entry, () => mapPaint());
    return result;
  };
  const picker = document.createElement('input');
  picker.type = 'file'; picker.accept = 'image/png,.png'; picker.multiple = true; picker.hidden = true;
  document.body.append(picker);
  let importEntry, importDraft, importObject;
  picker.onchange = async () => {
    const entry = importEntry, session = importDraft, object = importObject, files = [...picker.files];
    picker.value = '';
    if (!files.length || !session) return;
    try {
      const assets = [];
      for (const file of files) assets.push(await readMedia(file));
      if (entry.draft !== session || project !== session.owner || !isOpen(entry)) throw Error('Редактор Mapping закрыт.');
      if (object && scope.alphaObjectSelection?.locked(project.objects.find(item => item.id === object.id))) throw Error('Объект заблокирован.');
      withContext(entry, () => {
        session.record(); session.addMedia(assets);
        if (object) {
          object.mediaId = assets[0].id; object.mediaFit = 'native';
          initialize(object, assets[0]);
        }
        mapAssetId = assets[0].id; refresh(entry);
      });
      say('PNG добавлены в черновик Mapping.', 'good');
    } catch (error) { say(error.message, 'warn'); }
  };
  const previousHome = openHome300;
  openHome300 = async function (...args) {
    if (!hasChanges()) return previousHome.apply(this, args);
    if (document.querySelector('#modal').open) return;
    if (await resolveChanges([...contexts.values()], true)) return previousHome.apply(this, args);
    return false;
  };
  const previousNativeSave = scope.d3pbNativeSave051;
  scope.d3pbNativeSave051 = async function () {
    scope.alphaNumeric?.finish();
    if (!hasChanges()) return previousNativeSave();
    if (!scope.d3pbNativeCanQuit051?.()) return false;
    return await resolveChanges([...contexts.values()]) ? previousNativeSave() : 'cancelled';
  };
  function containing(object) { return [...contexts.values()].find(entry => entry.draft?.owner === project && entry.draft.contains(object)); }
  function modify(object, callback) {
    const entry = containing(object);
    if (!entry) throw Error('Черновик Mapping изменился.');
    const original = project.objects.find(item => item.id === object.id);
    if (scope.alphaObjectSelection?.locked(original)) throw Error('Объект заблокирован: ' + original.name);
    return withContext(entry, () => { entry.draft.record(); callback(entry.draft); refresh(entry); });
  }
  const originalMediaAssign = mediaAssign;
  mediaAssign = function (object, id, fit) {
    if (scope.alphaObjectSelection?.locked(object)) { say('Объект заблокирован.', 'warn'); return; }
    if (!eligible(object)) return originalMediaAssign.apply(this, arguments);
    return scope.alphaMappingDraft.editFor(object.id, draft => modify(draft, () => {
      if (id) { draft.mediaId = id; initialize(draft, mediaAsset(id)); } else delete draft.mediaId;
      draft.mediaFit = fit || 'native';
    }));
  };
  scope.alphaMappingDraft = {
    candidates() {
      return project.objects.filter(object => eligible(object) && (object.type !== 'projector' || object.id === current.target))
        .map(object => current.draft.entries.get(object.id)?.draft || object);
    },
    hasChanges, isOpen: () => [...contexts.values()].some(entry => isOpen(entry)), focused, select: selectTarget,
    openFor(id) {
      if (primary.draft?.changed() && primary.target !== id) return newMapping(id);
      selectTarget(id, primary); active(primary); manager.open(primary.id); activate(primary); renderContext(primary); return primary;
    },
    editFor(id, action) {
      const object = project.objects.find(item => item.id === id);
      if (!eligible(object)) { say('Укажи разрешение поверхности перед редактированием Mapping.', 'warn'); return; }
      if (scope.alphaObjectSelection?.locked(object)) { say('Объект заблокирован.', 'warn'); return; }
      this.openFor(id);
      const draft = mapObject();
      if (draft?.id !== id) { say('Не удалось открыть выбранное полотно.', 'warn'); return; }
      return action(draft);
    },
    importFor(id) {
      const object = project.objects.find(item => item.id === id);
      if (scope.alphaObjectSelection?.locked(object)) { say('Объект заблокирован.', 'warn'); return; }
      if (!eligible(object)) { say('Укажи разрешение поверхности перед импортом PNG.', 'warn'); return; }
      return this.editFor(id, draft => this.pick(draft));
    },
    fitFor(id, fit) {
      const object = project.objects.find(item => item.id === id);
      if (!object) return;
      if (scope.alphaObjectSelection?.locked(object)) { say('Объект заблокирован.', 'warn'); return; }
      if (!eligible(object)) return originalMediaAssign(object, object.mediaId, fit);
      return this.editFor(id, draft => modify(draft, () => { draft.mediaFit = fit || 'native'; }));
    },
    assignAssetFor(object, asset, width, height) {
      if (scope.alphaObjectSelection?.locked(object)) { say('Объект заблокирован.', 'warn'); return; }
      if (!eligible(object)) {
        change(() => { project.media = [...mediaAssets(), asset]; object.mediaId = asset.id; object.mediaFit = 'stretch';
          if (object.type === 'model' && (!object.pxW || !object.pxH)) { object.pxW = width; object.pxH = height; } });
        return;
      }
      return this.editFor(object.id, draft => modify(draft, session => {
        session.addMedia([asset]); draft.mediaId = asset.id; draft.mediaFit = 'stretch'; initialize(draft, asset);
      }));
    },
    session(id) { return contexts.get(id)?.draft; },
    hasSession(id, session) { return session && contexts.get(id)?.draft === session && session.owner === project; },
    formContext() { return current?.tool.open ? current.id : null; },
    activateForForm(id) {
      const entry = contexts.get(id);
      if (entry?.tool.open && current !== entry) activate(entry);
    },
    leave: callback => resolveChanges([...contexts.values()], true).then(accepted => { if (accepted) callback(); }),
    validContext,
    restoreTools(snapshot) {
      for (const [id, value] of Object.entries(snapshot.tools || {})) {
        if (!isMapping(id) || !validContext(id) || !value.open) continue;
        const entry = contexts.get(id) || createContext(id, value.mappingTarget || null);
        if (!entry.draft?.changed()) {
          entry.draft = null;
          entry.renderRevision = -1;
          if (value.mappingTarget) selectTarget(value.mappingTarget, entry);
        }
      }
    },
    restoreActive(id) { const entry = contexts.get(id); if (entry?.tool.open) activate(entry); },
    guardLayout(snapshot, callback) {
      const entries = [...contexts.values()].filter(entry => entry.draft?.changed() && (!snapshot.tools[entry.id]?.open || (snapshot.tools[entry.id].mappingTarget && snapshot.tools[entry.id].mappingTarget !== entry.target)));
      if (!entries.length) return callback();
      return resolveChanges(entries, true).then(accepted => { if (accepted) callback(); });
    },
    assets: () => isOpen() ? active().assets() : mediaAssets(),
    asset: id => current?.draft?.owner === project ? current.draft.media.find(asset => asset.id === id) : undefined,
    contains: object => !!containing(object),
    regions(object, list) { modify(object, () => { if (list === undefined) delete object.contentMap; else object.contentMap = copy(list); }); },
    route(groups) {
      const session = active();
      if ([...groups.keys()].some(object => scope.alphaObjectSelection?.locked(object))) throw Error('Распределение содержит заблокированный объект.');
      session.record();
      for (const [object, list] of groups) session.object(object).contentMap = copy(list);
      refresh(current);
    },
    mask(object, asset, alreadyExists, mode = 'white') { modify(object, session => { if (!alreadyExists) session.addMedia([asset]); object.opacityMask022 = { id: asset.id, mode }; }); },
    removeMask(object) { modify(object, () => { delete object.opacityMask022; }); },
    atlas(object, asset, mask, added) {
      modify(object, session => { session.addMedia(added); object.mediaId = asset.id; object.mediaFit = 'stretch'; delete object.contentMap; if (mask) object.opacityMask022 = { id: mask.id, mode: 'white' }; });
    },
    outside(object, action) {
      const entry = containing(object);
      if (!entry) return action(object);
      const original = project.objects.find(item => item.id === object.id);
      return requestLeave(entry, () => { finishClose(entry); originalSwitch('stage'); action(original); });
    },
    pick(object) { importEntry = current; importDraft = active(); importObject = object; picker.click(); },
  };
  function organizeMapping(entry, bar, controls, actions) {
    const root = entry.root, views = root.querySelector('.mapviews');
    if (!views) return;
    const rail = document.createElement('aside'), body = document.createElement('div');
    body.className = 'alpha-map-body'; rail.className = 'alpha-map-rail';
    const group = (name, nodes) => {
      const details = document.createElement('details'), summary = document.createElement('summary');
      summary.textContent = name; details.append(summary, ...nodes.filter(Boolean));
      details.open = Boolean(entry.groups?.has(name));
      details.ontoggle = () => {
        entry.groups ??= new Set();
        if (details.open) entry.groups.add(name); else entry.groups.delete(name);
      };
      return details;
    };
    const tools = root.querySelector('.maptools');
    for (const [id,label] of [['mapMove','Сдвиг'],['mapDraw','Рамка'],['mapAdd','+ Регион'],['mapNative','1:1']]) {
      const button = root.querySelector('#'+id);
      if (button) { button.title = button.textContent; button.textContent = label; rail.append(button); }
    }
    const footer = root.querySelector('.mapbottom');
    const transforms = root.querySelector('.transform023');
    const extra = [...bar.querySelectorAll('button')].filter(b => b.id !== 'mapGoStage');
    const options = group('Инструменты', [tools, ...extra, ...actions]);
    const properties = group('Свойства', [transforms, footer]);
    if (footer?.querySelector('[data-map-field]') && !entry.groups) properties.open = true;
    const primary = root.querySelector('.mapbar');
    if (primary) root.prepend(primary);
    const work = document.createElement('div');
    work.className = 'alpha-map-work';
    work.append(rail,views);
    bar.remove();
    body.append(work,options,properties);
    for (const node of [...root.children]) {
      if (node !== primary && node !== controls) options.append(node);
    }
    root.append(body,controls);
  }
  function renderContext(entry, ...args) {
    if (!isOpen(entry) || entry.rendering) return;
    withContext(entry, () => {
      entry.rendering = true;
      try {
        active(entry);
        if (entry.draft.owner !== project) {
          entry.root.replaceChildren();
          const warning = document.createElement('p'); warning.textContent = 'Проект изменился. Черновик сохранён в памяти. Отмени его, чтобы продолжить редактирование.';
          const cancel = document.createElement('button'); cancel.textContent = 'Отменить изменения'; cancel.onclick = () => discard(entry);
          entry.root.append(warning, cancel); return;
        }
        const target = currentTarget(entry);
        const draft = target && entry.draft.object(target);
        if (draft && !ready(draft)) {
          entry.root.replaceChildren();
          const bar = document.createElement('div'); bar.className = 'feedtop';
          const heading = document.createElement('h2'); heading.textContent = 'Mapping'; bar.append(heading);
          const select = document.createElement('select');
          for (const candidate of scope.alphaMappingDraft.candidates()) {
            const option = new Option(candidate.name, candidate.id, false, candidate.id === target.id); select.append(option);
          }
          select.onchange = () => { selectTarget(select.value, entry); mapAssetId = ''; mapRegionIndex = 0; refresh(entry); };
          const importButton = document.createElement('button'); importButton.textContent = '+ PNG'; importButton.onclick = () => scope.alphaMappingDraft.pick(draft);
          const note = document.createElement('p'); note.textContent = 'Выбери PNG, чтобы задать разрешение модели в черновике.';
          bar.append(select, importButton); entry.root.append(bar, note);
        } else inMapping(entry, () => originalRender.apply(this, args));
        entry.renderRevision = revision; entry.renderProject = project;
        const bar = entry.root.querySelector('.feedtop'); if (!bar) return;
        const heading = bar.querySelector('h2'); if (heading?.textContent.trim() === 'Mapping') heading.textContent = 'Раскладка';
        for (const button of bar.querySelectorAll('button')) if (button.textContent.trim() === 'Feeds') button.textContent = 'Выходы';
        const close = entry.root.querySelector('#mapGoStage');
        if (close) { close.textContent = 'Закрыть'; close.onclick = () => manager.close(entry.id); }
        const controls = document.createElement('div'); controls.className = 'row alpha-mapping-draft';
        const label = document.createElement('strong'); label.textContent = entry.draft.changed() ? 'Черновик · есть изменения' : 'Черновик · без изменений';
        const apply = document.createElement('button'); apply.textContent = 'Подтвердить'; apply.className = 'primary'; apply.disabled = !entry.draft.changed(); apply.onclick = () => confirmDraft(entry);
        const cancel = document.createElement('button'); cancel.textContent = 'Отменить изменения'; cancel.disabled = !entry.draft.changed(); cancel.onclick = () => discard(entry);
        const another = document.createElement('button'); another.textContent = 'Новый редактор'; another.onclick = () => newMapping(entry.target);
        const library = document.createElement('button'); library.textContent = 'Библиотека PNG'; library.onclick = () => mediaLibrary();
        const layers = document.createElement('button'); layers.textContent = 'Слои'; layers.onclick = () => switchTab('layers');
        controls.append(label, apply, cancel, another, library, layers); bar.after(controls);
        organizeMapping(entry, bar, controls, [another, library, layers]);
      } finally { entry.rendering = false; }
    });
  }
  renderMapping = function (...args) { if (current) return renderContext(current, ...args); };
  const style = document.createElement('style'); style.textContent = `
    body.hybrid .alpha-floating-tool .alpha-mapping-root{display:flex!important;position:static!important;flex:1;min-height:0;overflow:auto;flex-direction:column;padding:8px;gap:6px;background:var(--bg)}
    .alpha-mapping-root > *{flex-shrink:0}
    .alpha-mapping-root .mapviews{grid-template-columns:repeat(2,minmax(0,1fr));height:clamp(210px,40vh,380px);min-height:210px;gap:6px}
    .alpha-mapping-root .mapviews section{display:flex;flex-direction:column;min-height:0;overflow:hidden;background:var(--panel);border-color:var(--line)}
    .alpha-mapping-root .mapscroll{flex:1;min-height:0;max-height:none;overflow:auto;background:var(--bg)}
    .alpha-mapping-root .mapscroll canvas{margin:auto}
    .alpha-mapping-root .mapbottom{display:grid!important;grid-template-columns:minmax(140px,1fr) minmax(240px,2fr);gap:6px}
    .alpha-mapping-root .mapbottom > :is(.maplist,.mapprops){grid-column:auto;grid-row:auto;min-width:0}
    .alpha-mapping-root .maplist,.alpha-mapping-root .mapprops,.alpha-mapping-root .transform023{background:var(--panel);border-color:var(--line)}
    .alpha-mapping-root .maptools,.alpha-mapping-root .mapbar,.alpha-mapping-draft{flex-wrap:wrap}
    .alpha-map-body{display:flex;flex-direction:column;flex:1 0 240px;gap:4px}
    .alpha-map-work{display:flex;flex:1;min-height:180px;gap:4px}
    .alpha-map-rail{display:flex;flex-direction:column;width:74px;gap:3px}
    .alpha-mapping-root .alpha-map-work .mapviews{flex:1;min-width:0;height:auto;min-height:0}
    .alpha-map-body summary{cursor:pointer;background:var(--panel2);padding:4px}
    .alpha-map-body details[open]{max-height:28vh;overflow:auto}
    .alpha-mapping-root .alpha-mapping-draft{justify-content:flex-end}
    .alpha-mapping-draft strong{margin-right:auto}
    .alpha-mapping-root .mapbar select{max-width:28vw}
  `;
  document.head.append(style);
  if (isOpen(primary)) { active(primary); renderContext(primary); }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && focused() && !event.defaultPrevented && !mapDrag && !document.querySelector('#modal').open && !event.target.closest?.('input,textarea,select')) manager.close(current.id);
  });
  scope.addEventListener('beforeunload', event => { if (hasChanges()) { event.preventDefault(); event.returnValue = ''; } });
})(typeof window !== 'undefined' ? window : globalThis);
