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
  if (!root) return;
  let draft = null;
  const originalObject = mapObject;
  const originalRender = renderMapping;
  const originalSwitch = switchTab;
  const originalLibrary = mediaLibrary;
  const originalUndo = undo;
  const originalRedo = redo;
  function active() {
    if (!draft || draft.owner !== project) draft = new MappingDraft(project);
    return draft;
  }
  function eligible(object) { return mediaTarget(object) && resolution(object).every(value => value > 0); }
  mapObject = function () {
    const object = originalObject();
    return tab === 'mapping' && object ? active().object(object) : object;
  };
  function refresh() {
    mediaFrameCache.clear();
    if (tab === 'mapping') renderMapping();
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
  function requestLeave(leave) {
    if (draft?.owner !== project || !draft.changed()) { draft = null; leave(); return; }
    modal('Несохранённый Mapping', '<p>Применить изменения черновика к проекту?</p><button id="alpha-map-discard-close" type="button">Отменить изменения и закрыть</button>', () => {
      if (!confirmDraft()) return false;
      draft = null;
      document.querySelector('#modal').close();
      queueMicrotask(leave);
      return false;
    }, 'Подтвердить и закрыть');
    document.querySelector('#alpha-map-discard-close').onclick = () => {
      discard();
      draft = null;
      document.querySelector('#modal').close();
      leave();
    };
  }
  function historyStep(backward, fallback) {
    if (tab === 'mapping' && draft?.owner === project && (draft.history.length || draft.future.length)) {
      if (draft.step(backward)) refresh();
      return;
    }
    return fallback();
  }
  undo = () => historyStep(true, originalUndo);
  redo = () => historyStep(false, originalRedo);
  document.querySelector('#undo').onclick = undo;
  document.querySelector('#redo').onclick = redo;
  switchTab = function (target) {
    if (tab === 'mapping' && target !== 'mapping') return requestLeave(() => originalSwitch(target));
    return originalSwitch(target);
  };
  mediaLibrary = function (...args) {
    if (tab === 'mapping') return requestLeave(() => { originalSwitch('stage'); originalLibrary.apply(this, args); });
    return originalLibrary.apply(this, args);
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
      if (draft !== session || project !== session.owner || tab !== 'mapping') throw Error('Редактор Mapping закрыт.');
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
  scope.alphaMappingDraft = {
    hasChanges: () => draft?.owner === project && draft.changed(),
    leave: requestLeave,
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
      return requestLeave(() => { originalSwitch('stage'); action(original); });
    },
    pick(object) { importDraft = active(); importObject = object; picker.click(); },
  };
  renderMapping = function () {
    if (tab !== 'mapping') return originalRender.apply(this, arguments);
    active();
    if (!eligible(project.objects.find(object => object.id === selected))) {
      const first = project.objects.find(object => object.type !== 'projector' && eligible(object));
      if (first) selected = first.id;
    }
    originalRender.apply(this, arguments);
    const bar = root.querySelector('.feedtop');
    if (!bar) return;
    const controls = document.createElement('div');
    controls.className = 'row alpha-mapping-draft';
    const label = document.createElement('strong');
    label.textContent = draft.changed() ? 'Черновик · есть изменения' : 'Черновик · без изменений';
    const apply = document.createElement('button');
    apply.textContent = 'Подтвердить'; apply.className = 'primary'; apply.disabled = !draft.changed(); apply.onclick = confirmDraft;
    const cancel = document.createElement('button');
    cancel.textContent = 'Отменить изменения'; cancel.disabled = !draft.changed(); cancel.onclick = discard;
    controls.append(label, apply, cancel);
    bar.after(controls);
  };
  scope.addEventListener('beforeunload', event => {
    if (draft?.changed()) { event.preventDefault(); event.returnValue = ''; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
