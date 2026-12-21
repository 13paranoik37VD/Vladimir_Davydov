/* Shared Stage selection and the existing project group representation. */
(function (scope) {
  'use strict';
  function toggleIds(ids, id) {
    const next = new Set(ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return [...next];
  }
  function protectedObjectChanged(before, after, allowUnlock = false) {
    if (!after || (!allowUnlock && after.alphaLocked !== true)) return true;
    const comparable = object => Object.fromEntries(Object.entries(object).filter(([key]) => key !== 'visible' && key !== 'alphaLocked'));
    return JSON.stringify(comparable(before)) !== JSON.stringify(comparable(after));
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { toggleIds, protectedObjectChanged };
    return;
  }
  const list = scope.alphaStageTools?.tools.tools.get('objects')?.element;
  if (!list) return;
  const tree = list.querySelector('#tree');
  const search = list.querySelector('.tree-search input');
  if (!tree || !search) return;
  let ids = [], idSet = new Set(), owner = null, primary = null, press = null, plainPress = null, projectionRef = null;
  function sync() {
    if (owner !== project.projectId300 || primary !== selected) {
      owner = project.projectId300;
      primary = selected;
      ids = selected ? [selected] : [];
      if (obj()?.type === 'projector') ids = [...new Set([...ids, ...projectionSelection])];
    } else if (obj()?.type === 'projector' && projectionRef !== projectionSelection) {
      ids = [...new Set([selected, ...projectionSelection])];
    }
    projectionRef = projectionSelection;
    const objects = new Map(project.objects.map(object => [object.id, object]));
    ids = ids.filter(id => objects.has(id));
    idSet = new Set(ids);
    return ids.map(id => objects.get(id));
  }
  function select(next, active = next.at(-1) || null) {
    owner = project.projectId300;
    ids = [...new Set(next)];
    idSet = new Set(ids);
    selected = primary = active;
    projectionSelection = obj()?.type === 'projector' ? new Set(ids.filter(id => project.objects.find(object => object.id === id)?.type === 'projector')) : new Set();
    projectionRef = projectionSelection;
  }
  function toggle(object) {
    sync();
    const next = toggleIds(ids, object.id);
    select(next, next.includes(object.id) ? object.id : next.at(-1) || null);
    renderAll();
  }
  const previousSelected = isSelectedPJ;
  isSelectedPJ = object => (owner === project.projectId300 && primary === selected && idSet.has(object.id)) || previousSelected(object);
  const previousGroup = groupPJ;
  function locked(object) {
    return !!object && (object.alphaLocked === true || workspaceUI080.isCalibrationLocked?.(object) === true);
  }
  function unlocked(items) {
    if (!items.some(locked)) return true;
    say('Выделение содержит заблокированный объект. Разблокируй его перед изменением.', 'warn');
    return false;
  }
  let unlocking = new Set(), protectedChange = null;
  function restoreFields(target, baseline, except = null) {
    for (const key of Object.keys(target)) if (key !== except && !Object.hasOwn(baseline, key)) delete target[key];
    for (const [key, value] of Object.entries(baseline)) {
      if (key !== except && JSON.stringify(target[key]) !== JSON.stringify(value)) target[key] = value;
    }
  }
  function beginProtectedChange() {
    if (protectedChange) return { nested: true };
    if (!project.objects.some(object => object.alphaLocked === true)) return null;
    const source = project, before = snapshot0214(source), originals = new Map(source.objects.map(object => [object.id, object]));
    const selection = { selected, ids: [...ids], owner, primary, projection: new Set(projectionSelection) };
    const journal = { history: history.slice(), future: future.slice(), revision, dirty, feedResult };
    const protectedObjects = before.objects.filter(object => object.alphaLocked === true);
    const transaction = {
      before,
      check() {
        const changed = protectedObjects.find(object => protectedObjectChanged(object, project.objects.find(item => item.id === object.id), unlocking.has(object.id)));
        if (changed) throw Error('Объект заблокирован: ' + changed.name + '. Разблокируй его перед изменением.');
      },
      restore() {
        const restored = before.objects.map(object => {
          const original = originals.get(object.id);
          restoreFields(original, object);
          return original;
        });
        restoreFields(source, before, 'objects'); source.objects = restored; project = source;
        selected = selection.selected; ids = selection.ids; idSet = new Set(ids); owner = selection.owner; primary = selection.primary;
        projectionSelection = selection.projection; projectionRef = projectionSelection;
        ({ history, future, revision, dirty, feedResult } = journal);
        updateUndo();
      },
      finish() { protectedChange = null; },
    };
    return protectedChange = transaction;
  }
  const previousLoad = loadProject;
  loadProject = function (raw) {
    const result = previousLoad.apply(this, arguments);
    if (!String(raw).includes('"alphaLocked"')) return result;
    const protectedIds = new Set(JSON.parse(raw).objects.filter(object => object.alphaLocked === true).map(object => object.id));
    for (const object of result.objects) if (protectedIds.has(object.id)) object.alphaLocked = true;
    return result;
  };
  scope.alphaObjectSelection = {
    members(object) {
      const items = sync();
      if (items.length > 1 && items.includes(object)) return items;
      return object.type === 'projector' ? previousGroup(object) : moveGroups && object.group ? groupMembers(object) : [object];
    },
    objects: sync, locked, beginProtectedChange,
    allow(items) { return unlocked(items); },
    assertUnlocked(items) {
      if (!unlocked(items)) throw Error('Операция содержит заблокированные объекты.');
    },
    canMove(object) {
      if (scope.alphaSpecialist?.blocksScene()) { say('Заверши операцию физической калибровки перед перемещением.', 'warn'); return false; }
      return unlocked(this.members(object));
    },
    selectOne(object) { select(object ? [object.id] : []); },
  };
  // Preserve Shift-drag panning. A Shift-click without motion toggles selection.
  document.addEventListener('pointerdown', event => {
    if (event.target !== canvas || tab !== 'stage' || event.button !== 0 || event.altKey || previewClean || aimPick || rotatePick) return;
    const object = pickObject(event);
    if (event.shiftKey) { press = object ? { id: event.pointerId, object, x: event.clientX, y: event.clientY } : null; return; }
    if (event.metaKey || event.ctrlKey) return;
    const current = sync();
    const gizmo = pickGizmo(event);
    if (gizmo) {
      if (!scope.alphaObjectSelection.canMove(gizmo.o) || (document.querySelector('#gizmoMode').value === 'rotate' && current.length > 1 && current.some(item => item.type !== 'projector'))) {
        event.preventDefault(); event.stopImmediatePropagation();
        if (current.length > 1 && current.some(item => item.type !== 'projector')) say('Для смешанного выделения открой «Трансформация…» в списке объектов.', 'warn');
      }
      return;
    }
    if (object) {
      if (current.includes(object) && current.length > 1) {
        select(ids, object.id);
        plainPress = { id: event.pointerId, object };
      } else select([object.id]);
      if (!scope.alphaObjectSelection.canMove(object)) {
        plainPress = null; event.preventDefault(); event.stopImmediatePropagation(); renderAll();
      }
    } else select([]);
  }, true);
  canvas.addEventListener('pointerup', event => {
    const pending = press; press = null;
    const plain = plainPress; plainPress = null;
    if (plain?.id === event.pointerId && !pointer?.drag) { select([plain.object.id]); renderAll(); }
    if (!pending || event.pointerId !== pending.id || Math.hypot(event.clientX - pending.x, event.clientY - pending.y) > 3 || pointer?.drag) return;
    if (pointer?.id === event.pointerId) finishDrag();
    toggle(pending.object);
  }, true);
  canvas.addEventListener('pointercancel', () => { press = null; plainPress = null; }, true);
  const controls = document.createElement('div'); controls.className = 'alpha-object-selection-controls';
  const grouping = document.createElement('select'); grouping.setAttribute('aria-label', 'Группировка списка объектов');
  grouping.add(new Option('По типам', 'type')); grouping.add(new Option('По группам', 'group'));
  const count = document.createElement('span'); count.setAttribute('aria-live', 'polite');
  const create = document.createElement('button'); create.type = 'button'; create.textContent = 'Группа…';
  const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Разгруппировать';
  const lock = document.createElement('button'); lock.type = 'button'; lock.textContent = 'Блокировать';
  const unlock = document.createElement('button'); unlock.type = 'button'; unlock.textContent = 'Разблокировать';
  const transform = document.createElement('button'); transform.type = 'button'; transform.textContent = 'Трансформация…';
  controls.append(grouping, create, remove, lock, unlock, transform, count); tree.before(controls);
  lock.onclick = () => { const items = sync().filter(item => !item.alphaLocked); if (items.length) change(() => { for (const item of items) item.alphaLocked = true; }); };
  unlock.onclick = () => {
    const items = sync().filter(item => item.alphaLocked);
    if (!items.length) return;
    unlocking = new Set(items.map(item => item.id));
    try { change(() => { for (const item of items) delete item.alphaLocked; }); }
    finally { unlocking.clear(); }
  };
  transform.onclick = () => {
    const items = sync(); if (items.length < 2 || !unlocked(items)) return;
    const fields = ['X', 'Y', 'Z'].map((axis, index) => `<label>${axis} · °<input id="alphaTransform${index}" type="number" value="0" step="0.1"></label>`).join('');
    modal('Трансформация выделения', '<p>Поворот вокруг общего центра и единый масштаб. Оптика проекторов сохраняется.</p><div class="formgrid">' + fields + '<label>Масштаб<input id="alphaTransformScale" type="number" value="1" min="0.0001" max="1000" step="0.0001"></label></div>', () => {
      if (!unlocked(items)) return false;
      const delta = [0, 1, 2].map(index => Number(document.querySelector('#alphaTransform' + index).value));
      const factor = Number(document.querySelector('#alphaTransformScale').value);
      if (!delta.every(Number.isFinite) || !Number.isFinite(factor) || factor <= 0 || factor > 1000) throw Error('Некорректный угол или масштаб.');
      const pivot = mul(items.reduce((sum, item) => add(sum, item.pos), V()), 1 / items.length);
      const position = value => add(pivot, mul(rotate(sub(value, pivot), delta), factor));
      const updates = items.map(item => {
        const pos = position(item.pos);
        if (item.type === 'projector') {
          const aim = position(item.aim), basis = projectorBasis(item), next = projectorBasis({ ...item, pos, aim, roll: 0 });
          if (!basis || !next) throw Error('Некорректное направление проектора.');
          const right = rotate(basis.r, delta), roll = Math.atan2(dot(right, next.u), dot(right, next.r)) * 180 / Math.PI;
          return { item, value: { pos, aim, roll } };
        }
        const scale = (item.scale || 1) * factor;
        if (scale < 0.0001 || scale > 1000) throw Error('Масштаб объекта вне допустимого диапазона.');
        return { item, value: { pos, rot: matrixEuler(item.rot, delta), scale } };
      });
      if (updates.some(({ value }) => [...value.pos, ...(value.aim || [])].some(v => !Number.isFinite(v) || Math.abs(v) > 100000))) throw Error('Координата вне допустимого диапазона.');
      change(() => { for (const { item, value } of updates) Object.assign(item, value); });
    }, 'Применить');
  };
  const duplicate = list.querySelector('#duplicate'), deleteButton = list.querySelector('#remove');
  const previousDuplicate = duplicate.onclick;
  duplicate.onclick = () => {
    const items = sync();
    if (items.length < 2) return previousDuplicate();
    try { const copies = workspaceUI080.duplicateSelection(items); select(copies.map(item => item.id)); renderAll(); }
    catch (error) { say(error.message, 'warn'); }
  };
  deleteButton.onclick = () => {
    const items = sync(); if (!items.length || !unlocked(items)) return;
    const projectId = project.projectId300, removeIds = new Set(items.map(item => item.id));
    const label = items.length === 1 ? items[0].name : 'выбранные объекты (' + String(items.length) + ')';
    modal('Удаление объектов', '<p>Удалить ' + safe(label) + '?</p><p>Действие можно отменить через Undo.</p>', () => {
      if (project.projectId300 !== projectId || !unlocked(project.objects.filter(item => removeIds.has(item.id)))) return false;
      change(() => {
        project.objects = project.objects.filter(item => !removeIds.has(item.id));
        if (removeIds.has(project.target)) project.target = null;
        select(project.objects.length ? [project.objects[0].id] : []);
      });
    }, 'Удалить');
  };
  function deleteShortcut(event) {
    const toolId = event.target?.closest?.('.alpha-floating-tool')?.dataset.alphaTool;
    if (toolId && toolId !== 'objects' && !toolId.startsWith('object:')) return;
    if (scope.alphaKeyboard && !scope.alphaKeyboard.objectAction(event)) return;
    if (!['Delete', 'Backspace'].includes(event.key) || event.repeat || event.defaultPrevented || event.isComposing || event.target?.closest?.('input,textarea,select,[contenteditable=true]') || document.querySelector('#modal').open || document.querySelector('.home300[open]') || scope.alphaMappingDraft?.focused() || tab !== 'stage') return;
    event.preventDefault(); event.stopImmediatePropagation(); deleteButton.click();
  }
  scope.alphaObjectSelection.deleteShortcut = deleteShortcut;
  document.addEventListener('keydown', deleteShortcut, true);
  const editors = scope.alphaStageTools.editors;
  const previousRender = editors.render.bind(editors);
  editors.render = function (...args) {
    previousRender(...args);
    for (const [key, entry] of editors.entries) {
      const item = editors.current(key);
      if (!item || !(locked(item) || moveGroups && item.group && groupMembers(item).some(locked))) continue;
      if (!entry.body.querySelector('.alpha-object-lock-notice')) {
        const note = document.createElement('div'); note.className = 'note alpha-object-lock-notice'; note.textContent = 'Объект или его группа заблокированы · параметры доступны для просмотра'; entry.body.prepend(note);
      }
      for (const control of entry.body.querySelectorAll('input,select,button,textarea')) control.disabled = true;
    }
  };
  create.onclick = () => {
    const items = sync(); if (!items.length) return;
    const initial = items.every(item => item.group?.id === items[0].group?.id) ? items[0].group?.name || '' : '';
    modal('Группа объектов', '<label>Название группы<input id="alphaObjectGroupName" maxlength="100"></label>', () => {
      const name = document.querySelector('#alphaObjectGroupName').value.trim();
      if (!name) throw Error('Укажи название группы.');
      const group = { id: items.every(item => item.group?.id && item.group.id === items[0].group?.id) ? items[0].group.id : uid(), name };
      change(() => { for (const item of project.objects) if (items.includes(item) || item.group?.id === group.id) item.group = { ...group }; });
    }, 'Сохранить группу');
    document.querySelector('#alphaObjectGroupName').value = initial;
  };
  remove.onclick = () => { const items = sync(); if (items.some(item => item.group)) change(() => { for (const item of items) delete item.group; }); };
  function redrawGroups(rows) {
    if (grouping.value !== 'group') return;
    const groups = new Map();
    for (const row of rows) {
      const item = project.objects.find(object => object.id === row.dataset.id);
      if (!item) continue;
      const key = item.group?.id || '', title = item.group?.name || 'Без группы';
      if (!groups.has(key)) groups.set(key, { title, rows: [] });
      groups.get(key).rows.push(row);
    }
    tree.replaceChildren();
    for (const [key, group] of groups) {
      const details = document.createElement('details'); details.className = 'tree-group024'; details.dataset.group = 'alpha:' + key;
      const summary = document.createElement('summary'); summary.textContent = group.title;
      const badge = document.createElement('small'); badge.textContent = String(group.rows.length); summary.append(badge);
      details.append(summary, ...group.rows); details.open = true; details.hidden = group.rows.every(row => row.hidden);
      tree.append(details);
    }
  }
  const previousTree = renderTree;
  renderTree = function (...args) {
    sync(); previousTree.apply(this, args);
    const rows = [...tree.querySelectorAll('.tree-row[data-id]')];
    for (const row of rows) {
      const item = project.objects.find(object => object.id === row.dataset.id);
      if (!item) continue;
      row.classList.toggle('active', ids.includes(item.id));
      if (locked(item)) { const name = row.querySelector('.name'); if (name) { name.textContent += ' · заблок.'; name.title = 'Заблокирован: ' + item.name; } }
      const previous = row.onclick;
      row.onclick = event => {
        if (event.target.closest('button,input,select')) return previous?.call(row, event);
        if (event.shiftKey || event.ctrlKey || event.metaKey) toggle(item);
        else { select([item.id]); renderAll(); }
      };
    }
    redrawGroups(rows);
    count.textContent = 'Выбрано: ' + ids.length;
    create.disabled = ids.length === 0;
    const items = sync();
    remove.disabled = !items.some(item => item.group);
    lock.disabled = !items.some(item => !item.alphaLocked);
    unlock.disabled = !items.some(item => item.alphaLocked);
    transform.disabled = items.length < 2 || items.some(locked);
    deleteButton.disabled = !items.length || items.some(locked);
  };
  grouping.onchange = () => renderTree();
  const style = document.createElement('style'); style.textContent = '.alpha-object-selection-controls{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:5px;border-bottom:1px solid var(--line)}.alpha-object-selection-controls span{font-size:11px;color:var(--muted)}.alpha-object-selection-controls select{max-width:100%}';
  document.head.append(style);
  renderTree();
})(typeof window !== 'undefined' ? window : globalThis);
