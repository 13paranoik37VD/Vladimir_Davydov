/* Shared Stage selection and the existing project group representation. */
(function (scope) {
  'use strict';
  function toggleIds(ids, id) {
    const next = new Set(ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return [...next];
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { toggleIds };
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
  groupPJ = object => {
    const items = sync();
    return items.length > 1 && items.includes(object) ? items : previousGroup(object);
  };
  scope.alphaObjectSelection = {
    members(object) {
      const items = sync();
      if (items.length > 1 && items.includes(object)) return items;
      return object.type === 'projector' ? previousGroup(object) : moveGroups && object.group ? groupMembers(object) : [object];
    },
    objects: sync,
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
    if (gizmo) return;
    if (object) {
      if (current.includes(object) && current.length > 1) {
        select(ids, object.id);
        plainPress = { id: event.pointerId, object };
      } else select([object.id]);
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
  controls.append(grouping, create, remove, count); tree.before(controls);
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
    remove.disabled = !sync().some(item => item.group);
  };
  grouping.onchange = () => renderTree();
  const style = document.createElement('style'); style.textContent = '.alpha-object-selection-controls{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:5px;border-bottom:1px solid var(--line)}.alpha-object-selection-controls span{font-size:11px;color:var(--muted)}.alpha-object-selection-controls select{max-width:100%}';
  document.head.append(style);
  renderTree();
})(typeof window !== 'undefined' ? window : globalThis);
