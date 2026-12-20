/* Named layouts contain only local UI settings and object identities. */
(function (scope) {
  'use strict';
  class WorkspaceLibrary {
    constructor(value = {}) {
      this.profiles = Array.isArray(value.profiles) ? value.profiles.filter(item => item && typeof item.id === 'string' && typeof item.name === 'string' && item.layout) : [];
      this.activeId = this.profiles.some(item => item.id === value.activeId) ? value.activeId : null;
      this.last = value.last || null;
    }
    name(value, except = null) {
      const name = String(value || '').trim().slice(0, 120);
      if (!name) throw Error('Введите название рабочего пространства.');
      if (this.profiles.some(item => item.id !== except && item.name.toLocaleLowerCase() === name.toLocaleLowerCase())) throw Error('Рабочее пространство с таким названием уже существует.');
      return name;
    }
    create(id, name, layout) {
      if (this.profiles.some(item => item.id === id)) throw Error('Рабочее пространство уже существует.');
      this.profiles.push({ id, name: this.name(name), layout });
      this.activeId = id;
    }
    get(id = this.activeId) { return this.profiles.find(item => item.id === id); }
    save(id, layout) {
      const profile = this.get(id);
      if (!profile) throw Error('Рабочее пространство не найдено.');
      profile.layout = layout;
      this.activeId = id;
    }
    rename(id, name) {
      const profile = this.get(id);
      if (!profile) throw Error('Рабочее пространство не найдено.');
      profile.name = this.name(name, id);
    }
    remove(id) {
      this.profiles = this.profiles.filter(item => item.id !== id);
      if (this.activeId === id) this.activeId = null;
    }
    serialize() { return { schema: 1, profiles: this.profiles, activeId: this.activeId, last: this.last }; }
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WorkspaceLibrary };
    return;
  }
  const manager = scope.alphaStageTools?.tools;
  const editors = scope.alphaStageTools?.editors;
  const views = scope.alphaViews;
  const timeline = scope.alphaTimeline;
  const top = document.querySelector('#hyTop');
  if (!manager || !editors || !views || !timeline || !top) return;
  const storageKey = 'd3pb-alpha-named-workspaces-v1';
  function read() {
    try { return new WorkspaceLibrary(JSON.parse(localStorage.getItem(storageKey) || '{}')); }
    catch { return new WorkspaceLibrary(); }
  }
  let library = read(), restoring = false, autoTimer = 0;
  let startupPending = !!library.last;
  const menu = new AlphaContextMenu();
  const trigger = document.createElement('button'); trigger.type = 'button'; trigger.textContent = 'Рабочие пространства ▾';
  trigger.setAttribute('aria-haspopup', 'menu'); top.append(trigger);
  function updateTitle() {
    trigger.title = library.get()?.name || 'Пользовательские рабочие пространства';
  }
  function capture() {
    return { projectId: project.projectId300, workspace: tab === 'feed' ? 'feed' : 'stage', windows: manager.capture(), views: views.capture(), timeline: timeline.capture() };
  }
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify(library.serialize())); updateTitle(); return true; }
    catch (error) { say('Рабочее пространство не сохранено: ' + error.message, 'warn'); return false; }
  }
  function mutate(action) {
    const before = JSON.stringify(library.serialize());
    try {
      action();
      library.last = capture();
      if (!persist()) { library = new WorkspaceLibrary(JSON.parse(before)); updateTitle(); return false; }
      return true;
    } catch (error) { library = new WorkspaceLibrary(JSON.parse(before)); updateTitle(); throw error; }
  }
  function saveLast() {
    if (restoring || startupPending) return;
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => { if (!restoring && !startupPending) { library.last = capture(); persist(); } }, 350);
  }
  function relevantWindows(layout) {
    const prefix = 'object:' + encodeURIComponent(project.projectId300) + ':';
    const entries = Object.entries(layout.windows?.tools || {}).filter(([id]) => id.startsWith('mapping:') ? scope.alphaMappingDraft?.validContext(id) : manager.tools.has(id) || id.startsWith(prefix) || scope.alphaSpecialist?.supports(id));
    return { ...layout.windows, tools: Object.fromEntries(entries) };
  }
  function apply(layout, id = library.activeId) {
    if (!layout?.views || !layout?.timeline || !layout?.windows) return;
    const windows = relevantWindows(layout);
    function applyNow() {
      restoring = true; clearTimeout(autoTimer);
      try {
        const prefix = 'object:' + encodeURIComponent(project.projectId300) + ':';
        for (const key of Object.keys(manager.settings)) {
          if (key.startsWith(prefix) && !Object.hasOwn(windows.tools, key)) manager.settings[key].open = false;
        }
        scope.alphaDetached?.prepare(windows);
        manager.restore(windows, () => { editors.restoreOpenEditors(); scope.alphaMappingDraft?.restoreTools(windows); scope.alphaSpecialist?.restoreTools(windows); scope.alphaAuxiliary?.restore(windows); });
        scope.alphaMappingDraft?.restoreActive(windows.active);
        switchTab(layout.workspace === 'feed' ? 'feed' : 'stage');
        views.restore(layout.views);
        timeline.restore(layout.timeline);
        renderAll();
        scope.alphaDetached?.restore(windows);
        library.activeId = library.get(id)?.id || null;
        library.last = capture();
        persist();
        say('Рабочее пространство восстановлено' + (library.get() ? ' · ' + library.get().name : ''), 'good');
      } finally { restoring = false; }
    }
    const restore = () => scope.alphaSpecialist?.guardLayout ? scope.alphaSpecialist.guardLayout(windows, applyNow) : applyNow();
    if (scope.alphaMappingDraft?.guardLayout) return scope.alphaMappingDraft.guardLayout(windows, restore);
    restore();
  }
  function nameDialog(title, initial, action, confirmText) {
    modal(title, '<label for="alphaWorkspaceName">Название</label><input id="alphaWorkspaceName" type="text" maxlength="120" class="wide">', () => {
      const name = document.querySelector('#alphaWorkspaceName').value;
      if (!mutate(() => action(name))) return false;
    }, confirmText);
    const input = document.querySelector('#alphaWorkspaceName');
    input.value = initial || '';
    input.focus(); input.select();
  }
  function create() {
    nameDialog('Новое рабочее пространство', '', name => library.create(uid(), name, capture()), 'Создать');
  }
  function saveProfile() {
    const active = library.get();
    if (active && mutate(() => library.save(active.id, capture()))) say('Сохранено рабочее пространство · ' + active.name, 'good');
  }
  function renameProfile() {
    const active = library.get();
    if (active) nameDialog('Переименовать рабочее пространство', active.name, name => library.rename(active.id, name), 'Сохранить');
  }
  function deleteProfile() {
    const active = library.get();
    if (!active) return;
    modal('Удалить рабочее пространство?', '<p>Удалить сохранённую конфигурацию интерфейса?</p>', () => {
      if (!mutate(() => library.remove(active.id))) return false;
    }, 'Удалить');
  }
  trigger.onclick = () => {
    const items = [{ label: 'Создать рабочее пространство…', action: create }];
    const active = library.get();
    if (active) items.push({ label: 'Сохранить «' + active.name + '»', action: saveProfile }, { label: 'Переименовать…', action: renameProfile }, { label: 'Удалить…', action: deleteProfile });
    if (library.profiles.length) items.push(null, ...library.profiles.map(profile => ({ label: (profile.id === library.activeId ? '✓ ' : '') + profile.name, action: () => apply(profile.layout, profile.id) })));
    const bounds = trigger.getBoundingClientRect(); menu.open(items, bounds.left, bounds.bottom);
  };
  const previousSwitch = switchTab;
  switchTab = function (...args) { const result = previousSwitch.apply(this, args); saveLast(); return result; };
  scope.addEventListener('alpha-workspace-change', saveLast);
  function restoreStartup() {
    if (!startupPending) return;
    startupPending = false;
    apply(library.last);
  }
  // Project loading and the startup library dialog are asynchronous. Restore
  // the last UI layout only after the actual project has been loaded or chosen.
  const home = document.querySelector('.home300');
  if (home) new MutationObserver(() => { if (startupPending && !home.open) restoreStartup(); }).observe(home, { attributes: true, attributeFilter: ['open'] });
  const previousRender = renderAll;
  renderAll = function (...args) {
    const result = previousRender.apply(this, args);
    if (startupPending && library.last?.projectId === project.projectId300 && !home?.open) requestAnimationFrame(restoreStartup);
    return result;
  };
  if (startupPending && library.last?.projectId === project.projectId300 && !home?.open) requestAnimationFrame(restoreStartup);
  scope.addEventListener('pagehide', () => {
    if (!startupPending && !restoring) { clearTimeout(autoTimer); library.last = capture(); persist(); }
  });
  updateTitle();
})(typeof window !== 'undefined' ? window : globalThis);
