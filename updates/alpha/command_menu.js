/* One persistent command bar, with Stage and Feeds as the main workspaces. */
(function (scope) {
  'use strict';
  const top = document.querySelector('#hyTop'), sub = document.querySelector('#hySub');
  const stage = scope.alphaStageTools, views = scope.alphaViews;
  if (!top || !sub || !stage?.objectMenu || !views) return;
  const legacy = [...top.querySelectorAll('button')];
  const workspace = legacy.find(button => button.textContent.includes('Рабочие пространства'));
  const settings = document.querySelector('.toolbar > .compactMore050 > summary, .toolbar .global-tools > .compactMore050 > summary, .global-tools > .compactMore050 > summary');
  if (settings) settings.textContent = 'Настройки ▾';
  for (const button of legacy) {
    if (['Мэппинг', 'Калибровка'].includes(button.textContent.trim())) button.classList.add('alpha-legacy-command');
  }
  const count = document.querySelector('[aria-label="Конфигурация 3D-видов"]');
  count?.classList.add('alpha-legacy-command');
  const menu = new AlphaContextMenu();
  const command = (label, action) => ({ label, action });
  function trigger(label, items) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = label + ' ▾';
    button.setAttribute('aria-haspopup', 'menu');
    button.addEventListener('click', () => {
      const rect = button.getBoundingClientRect(); menu.open(items(), rect.left, rect.bottom);
    });
    top.insertBefore(button, workspace || null);
  }
  function onStage(action) {
    if (tab !== 'stage') switchTab('stage');
    if (tab === 'stage') action();
  }
  function fitSelected() {
    const objects = scope.alphaObjectSelection?.objects().filter(object => object.visible) || [];
    if (objects.length) fit(objects); else fit();
  }
  // Keep the original handlers and dynamic engine/camera state.
  const secondary = ['engine026', 'view055'].map(id => document.getElementById(id) || document.querySelector('.'+id)).filter(control => control?.tagName === 'BUTTON');
  for (const control of secondary) control.classList.add('alpha-legacy-command');
  function openTools() {
    return [...stage.tools.tools.values()].filter(tool => tool.open).map(tool => {
      const title = tool.heading.querySelector('span')?.textContent || tool.heading.firstChild.textContent;
      return command(title.trim() || tool.id, () => stage.tools.open(tool.id));
    });
  }
  trigger('Объекты', stage.objectMenu);
  trigger('Виды', () => [
    command('Один вид', () => onStage(() => views.setCount(1))),
    command('Два вида', () => onStage(() => views.setCount(2))),
    command('Четыре вида', () => onStage(() => views.setCount(4))),
    null, command('Приблизить выделенное · F', () => onStage(fitSelected)),
    command('Вписать сцену', () => onStage(() => fit())),
    ...secondary.map(control => command(control.textContent, () => control.click())),
    ...(openTools().length ? [null, { label: 'Открытые окна', children: openTools }] : []),
    command('Проверить сцену', () => switchTab('check')),
  ]);
  trigger('Проекция', () => [
    command('Проектирование проекции', stage.openProjection),
    command('Авторасстановка', () => (scope.alphaDetached?.query('#fillPJ019') || document.getElementById('fillPJ019')).click()),
    ...(obj()?.type === 'projector' ? [command('Параметры проектора', () => stage.editors.open(obj()))] : []),
  ]);
  trigger('Мэппинг', () => [
    command('Редактор мэппинга', () => switchTab('mapping')),
    command('Слои / композиция', () => switchTab('layers')),
    command('Библиотека PNG', () => document.querySelector('#mediaLibrary').click()),
  ]);
  trigger('Калибровка', () => [
    command('Auto Blend', () => (scope.alphaDetached?.query('#blendPJ019') || document.querySelector('#blendPJ019')).click()),
    command('Ручной блендинг', () => stage.calibrationMode('manual')),
    command('Коррекция растра', () => stage.calibrationMode('raster')),
    command('Универсальная / QuickCal', () => workspaceUI080.openUniversalCal()),
    command('Ледовая площадка', () => document.querySelector('#iceStudio0528').click()),
  ]);
  let lastTool = null;
  document.addEventListener('pointerdown', event => { lastTool = event.target.closest('.alpha-floating-tool')?.dataset.alphaTool || null; }, true);
  scope.alphaKeyboard = {
    objectAction(event) {
      const target = event.target;
      if (target?.closest?.('#alpha-timeline-dock,dialog[open]')) return false;
      const id = target?.closest?.('.alpha-floating-tool')?.dataset.alphaTool || (target === document.body ? lastTool : null);
      return !id || id === 'objects' || id.startsWith('object:');
    },
    timelineFocused(event) { return !!event.target?.closest?.('#alpha-timeline-dock'); },
  };
  function refresh() { sub.classList.toggle('alpha-legacy-command', tab !== 'feed'); }
  new MutationObserver(refresh).observe(sub, { childList: true });
  refresh();
  document.addEventListener('keydown', event => {
    if ((event.code !== 'KeyF' && event.key?.toLowerCase() !== 'f') || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || tab !== 'stage' || event.defaultPrevented ||
      event.target?.closest?.('input,textarea,select,[contenteditable],.alpha-floating-tool,#alpha-timeline-dock') || (document.querySelector('dialog[open]') && (!scope.alphaLegacyDialog || scope.alphaLegacyDialog.blocksScene(event)))) return;
    event.preventDefault(); event.stopImmediatePropagation(); fitSelected();
  }, true);
  const style = document.createElement('style'); style.textContent = `
    body.hybrid #hySub.alpha-legacy-command,body.hybrid #hyTop .alpha-legacy-command,body.hybrid .alpha-legacy-command{display:none!important}
    body.hybrid #hyTop{gap:4px;flex-wrap:wrap}
    body.hybrid #hyTop button[aria-haspopup=menu]{min-width:0}
  `; document.head.append(style);
})(typeof window !== 'undefined' ? window : globalThis);
