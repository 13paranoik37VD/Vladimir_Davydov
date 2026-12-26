/* Connect the existing Stage commands, drawing and inspector to Alpha tools. */
(function () {
  'use strict';
  const list = document.querySelector('.workspace > aside.left');
  const inspector = document.querySelector('.workspace > aside.right');
  const submenu = document.querySelector('#hySub');
  const shape = document.querySelector('#shapeMenu');
  if (!list || !inspector || !submenu || !shape || !window.AlphaFloatingTools || !window.AlphaContextMenu || !window.AlphaObjectEditors) return;

  const tools = new AlphaFloatingTools();
  const menu = new AlphaContextMenu();
  tools.register('objects', list, { x: 14, y: 120, width: 280, height: 480 });
  const editors = new AlphaObjectEditors(tools, inspector);
  window.alphaStageTools = { tools, editors };
  document.body.classList.add('alpha-floating-stage');
  requestAnimationFrame(resize);

  function selectObject(object) {
    if (!object) return false;
    selected = object.id;
    renderAll();
    return true;
  }
  function inspectorFor(object) {
    if (selectObject(object)) editors.open(object);
  }
  function command(id) { document.getElementById(id)?.click(); }
  function creationActions() {
    const led = [...shape.options].filter(option => option.value).map(option => ({
      label: option.textContent,
      action: () => { shape.value = option.value; shape.dispatchEvent(new Event('change', { bubbles: true })); },
    }));
    return [
      { label: 'LED-экран', children: () => led },
      { label: 'Поверхность / OBJ', action: () => command('addIce') },
      { label: 'Проектор', action: () => command('addPJ') },
    ];
  }
  function stageMenu(object, context = false) {
    const items = [];
    if (object) {
      items.push(
        { label: 'Параметры · ' + object.name, action: () => inspectorFor(object) },
        { label: 'Дублировать', action: () => { if (selectObject(object)) command('duplicate'); } },
        { label: 'Удалить', action: () => { if (selectObject(object)) command('remove'); } },
        null,
      );
    }
    items.push(
      { label: 'Создать объект', children: creationActions },
      { label: 'Список объектов', action: () => tools.open('objects') },
      ...(context ? [{ label: 'Показать всю сцену', action: () => command('fit') }] : []),
      { label: 'Закрыть все инструменты', action: () => tools.closeAll() },
    );
    return items;
  }

  window.alphaStageTools.objectMenu = () => stageMenu(obj());

  submenu.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || tab !== 'stage' || !button.textContent.trim().startsWith('Объекты')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const bounds = button.getBoundingClientRect();
    menu.open(stageMenu(obj()), bounds.left, bounds.bottom);
  }, true);
  new MutationObserver(() => {
    if (tab !== 'stage') return;
    const button = [...submenu.querySelectorAll('button')].find(item => item.textContent.trim() === 'Объекты');
    if (button) button.textContent = 'Объекты ▾';
  }).observe(submenu, { childList: true, subtree: true });
  const initial = [...submenu.querySelectorAll('button')].find(item => item.textContent.trim() === 'Объекты');
  if (initial) initial.textContent = 'Объекты ▾';

  let rightDown = null;
  canvas.addEventListener('pointerdown', event => {
    if (event.button === 2) rightDown = { x: event.clientX, y: event.clientY, dragged: false };
  }, true);
  canvas.addEventListener('pointermove', event => {
    if (rightDown && Math.hypot(event.clientX - rightDown.x, event.clientY - rightDown.y) > 5) rightDown.dragged = true;
  }, true);
  canvas.addEventListener('contextmenu', event => {
    if (tab !== 'stage') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const moved = rightDown?.dragged;
    rightDown = null;
    if (moved) return;
    const object = pickObject(event);
    if (object) selectObject(object);
    menu.open(stageMenu(object, true), event.clientX, event.clientY);
  }, true);
  canvas.addEventListener('dblclick', event => {
    if (tab === 'stage') inspectorFor(pickObject(event));
  });
  // The legacy tree is rebuilt on selection, so a browser dblclick may land on
  // different DOM nodes. Match successive pointer presses by stable object ID.
  let lastListPress = null;
  document.addEventListener('pointerdown', event => {
    if (!list.contains(event.target)) lastListPress = null;
  }, true);
  list.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.shiftKey || event.metaKey || event.ctrlKey || event.target.closest('button,input,select')) {
      lastListPress = null;
      return;
    }
    const row = event.target.closest('.tree-row[data-id]');
    if (!row) { lastListPress = null; return; }
    const id = row.dataset.id;
    const now = performance.now();
    const repeated = lastListPress?.id === id && now - lastListPress.at < 500;
    lastListPress = repeated ? null : { id, at: now };
    if (repeated) {
      event.preventDefault();
      event.stopImmediatePropagation();
      inspectorFor(project.objects.find(object => object.id === id));
    }
  }, true);
  window.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
        event.target?.closest?.('input, textarea, select, [contenteditable], dialog[open]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    tools.setHidden(!tools.hidden);
  }, true);
})();
