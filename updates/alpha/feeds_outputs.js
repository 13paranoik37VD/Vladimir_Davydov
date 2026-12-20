/* One Feeds & Outputs workspace backed by the existing routing and raster commands. */
(function (scope) {
  'use strict';
  function outputCardWidth(available, count, width, height, zoom) {
    available = Math.max(1, available);
    const gap = 8;
    const columns = Math.max(1, Math.min(4, count, Math.floor((available + gap) / 220)));
    const ideal = Math.max(190, Math.min(count === 1 ? 570 : 365, (available - gap * (columns - 1)) / columns));
    const aspect = width / Math.max(1, height);
    return Math.min(available, Math.max(110, Math.floor(ideal * Math.min(1, aspect / (16 / 9)) * zoom / 100)));
  }
  function swappedOutputs(tiles, first, second) {
    return tiles.map(tile => ({ ...tile, out: tile.out === first ? second : tile.out === second ? first : tile.out }));
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { outputCardWidth, swappedOutputs };
    return;
  }
  const root = document.querySelector('#feed');
  const top = document.querySelector('#hyTop');
  const sub = document.querySelector('#hySub');
  if (!root || !top || !sub) return;
  root.classList.add('alpha-feeds-outputs');
  const mainButton = [...top.querySelectorAll('button')].find(button => button.textContent.trim() === 'Выходы');
  if (mainButton) for (const node of mainButton.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) node.textContent = node.textContent.replace('Выходы', 'Feeds & Outputs');
  }
  top.addEventListener('click', event => {
    if (event.target.closest('button') !== mainButton) return;
    event.preventDefault(); event.stopImmediatePropagation(); switchTab('feed');
  }, true);
  function compactCommands() {
    if (tab !== 'feed') return;
    for (const button of sub.querySelectorAll('button')) {
      if (['Обзор', 'Раскладка выходов'].includes(button.textContent.trim())) button.hidden = true;
    }
  }
  new MutationObserver(compactCommands).observe(sub, { childList: true });
  let pickedOutput = null;
  let observer = null;
  let currentProject = null;
  let sourceScroll = 0;
  function serverName(index) {
    return project.virtualServerNames080?.[index] || 'Сервер ' + String(index + 1).padStart(2, '0');
  }
  function updateSwapButtons() {
    for (const button of root.querySelectorAll('.alpha-output-swap')) {
      const active = Number(button.dataset.output) === pickedOutput;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
      button.textContent = active ? 'Отмена' : '⇄';
    }
  }
  function swapOutput(index) {
    if (pickedOutput === null) { pickedOutput = index; updateSwapButtons(); return; }
    const first = pickedOutput;
    pickedOutput = null;
    updateSwapButtons();
    if (first === index) return;
    const pack = packFeeds();
    const next = swappedOutputs(pack.tiles, first, index);
    const issue = next.filter(tile => tile.out === first || tile.out === index).map(tile => placementIssue(tile, next)).find(Boolean);
    if (issue) { say(issue, 'warn'); return; }
    if (!pack.tiles.some(tile => tile.out === first || tile.out === index)) return;
    editLayout(list => list.splice(0, list.length, ...next), 'Содержимое двух выходов обменено.');
  }
  function arrange(grid, groups, scale) {
    const available = grid.clientWidth || root.clientWidth || 600;
    const zoom = Number(scale?.value || 100);
    const single = groups.size === 1 && [...groups.values()][0].cards.length === 1;
    for (const group of groups.values()) {
      for (const { card, width, height } of group.cards) {
        const space = single ? available - 18 : (group.body.clientWidth || available) - 8;
        const cardWidth = outputCardWidth(space, group.cards.length, width, height, zoom);
        card.style.width = cardWidth + 'px';
        if (single) group.section.style.width = (cardWidth + 14) + 'px';
      }
    }
  }
  const originalRender = renderFeed;
  renderFeed = function (...args) {
    if (currentProject !== project) { currentProject = project; pickedOutput = null; sourceScroll = 0; }
    const originalStrip = root.querySelector('#sourceStrip');
    if (originalStrip) sourceScroll = originalStrip.scrollTop;
    observer?.disconnect();
    const result = originalRender.apply(this, args);
    if (tab !== 'feed') return result;
    compactCommands();
    const heading = root.querySelector('.feedtop h2');
    if (heading) heading.textContent = 'Feeds & Outputs';
    const pack = packFeeds();
    const grid = root.querySelector('.outgrid');
    if (!grid) return result;
    const settings = root.querySelector('#feedSettings');
    if (pickedOutput !== null && pickedOutput >= pack.outs.length) pickedOutput = null;
    const source = root.querySelector('#sourceStrip');
    if (source) source.scrollTop = sourceScroll;
    const groups = new Map();
    const cards = [...grid.querySelectorAll('.outcard[data-card]')];
    for (const card of cards) {
      const index = Number(card.dataset.card), output = pack.outs[index];
      if (!output) continue;
      const server = Math.floor(index / project.server.outputs);
      const [width, height] = output.raster || [project.server.width, project.server.height];
      if (!groups.has(server)) {
        const section = document.createElement('section');
        section.className = 'alpha-feed-server';
        section.dataset.serverIndex = String(server);
        const label = document.createElement('div'); label.className = 'alpha-feed-server-heading';
        const name = document.createElement('strong'); name.textContent = serverName(server);
        const summary = document.createElement('span');
        const outputs = pack.outs.slice(server * project.server.outputs, (server + 1) * project.server.outputs);
        summary.textContent = outputs.filter(item => item.items.length).length + ' / ' + outputs.length + ' занято';
        label.append(name, summary);
        const body = document.createElement('div'); body.className = 'alpha-feed-server-cards';
        section.append(label, body); grid.append(section);
        groups.set(server, { section, body, cards: [] });
      }
      const group = groups.get(server);
      group.body.append(card); group.cards.push({ card, width, height });
      const label = card.querySelector('.outlabel');
      const name = label?.querySelector('b');
      if (name) name.textContent = 'Out ' + (index % project.server.outputs + 1);
      const usage = label?.querySelector('span');
      if (usage) {
        const used = output.items.reduce((area, tile) => area + tile.w * tile.h, 0) / (width * height);
        usage.textContent = width + '×' + height + ' · свободно ' + Math.max(0, 100 * (1 - used)).toFixed(1) + '%';
      }
      const swap = document.createElement('button'); swap.type = 'button'; swap.className = 'alpha-output-swap';
      swap.dataset.output = String(index); swap.title = 'Обменять содержимое двух выходов';
      swap.setAttribute('aria-label', 'Обменять содержимое выхода ' + (index + 1));
      swap.onclick = () => swapOutput(index);
      label?.append(swap);
    }
    const single = cards.length === 1 && groups.size === 1;
    grid.classList.toggle('alpha-one-output', single);
    const details = root.querySelector(':scope > .feededit');
    if (single && details) grid.append(details);
    updateSwapButtons();
    const serverIndex = document.createElement('div');
    serverIndex.className = 'alpha-feed-server-index';
    for (let server = 0; server < project.server.count; server++) {
      const button = document.createElement('button'); button.type = 'button';
      const outputs = pack.outs.slice(server * project.server.outputs, (server + 1) * project.server.outputs);
      button.textContent = serverName(server) + ' · ' + outputs.filter(item => item.items.length).length + '/' + outputs.length;
      button.title = 'Перейти к выходам сервера';
      button.onclick = () => {
        if (!groups.has(server)) { feedPage = Math.floor(server * project.server.outputs / 24); renderFeed(); }
        root.querySelector('[data-server-index="' + server + '"]')?.scrollIntoView({ block: 'nearest' });
      };
      serverIndex.append(button);
    }
    settings?.after(serverIndex);
    const scale = root.querySelector('input[aria-label="Масштаб карты выходов"]');
    const reset = root.querySelector('button[title="Сбросить масштаб"]');
    const update = () => { arrange(grid, groups, scale); refreshFeedMedia(); };
    scale?.addEventListener('input', update);
    reset?.addEventListener('click', update);
    arrange(grid, groups, scale);
    let lastWidth = grid.clientWidth;
    observer = new ResizeObserver(() => {
      if (lastWidth === grid.clientWidth || !grid.clientWidth) return;
      lastWidth = grid.clientWidth; update();
    });
    observer.observe(grid);
    if (settings) settings.classList.add('alpha-feed-server-settings');
    refreshFeedMedia();
    return result;
  };
  const style = document.createElement('style');
  style.textContent = `
    body.hybrid .alpha-feeds-outputs{background:var(--bg);padding:8px 12px!important}
    .alpha-feeds-outputs .feedtop{padding:5px 0;margin:0 0 6px}
    .alpha-feeds-outputs .feedheading{padding:5px 0;margin:0;color:var(--text);letter-spacing:normal}
    .alpha-feeds-outputs .feedsettings,.alpha-feeds-outputs .sourcecard,.alpha-feeds-outputs .outcard,.alpha-feeds-outputs .feededit{background:var(--panel);border-color:var(--line);border-radius:var(--radius-control)}
    .alpha-feeds-outputs .sourcestrip{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));align-items:start;gap:6px;max-height:210px;overflow-x:hidden;overflow-y:auto;padding:3px 0}
    .alpha-feeds-outputs .sourcecard{width:100%;min-width:0;max-width:none;box-sizing:border-box;padding:6px;align-self:start}
    .alpha-feeds-outputs .sourcecard .sourcelabel{display:grid;grid-template-columns:minmax(0,1fr);gap:2px}
    .alpha-feeds-outputs .sourcecard .sourcelabel b{max-width:none;white-space:nowrap}
    .alpha-feeds-outputs .sourcecard svg{max-height:55px}
    .alpha-feeds-outputs .outgrid{display:grid!important;grid-template-columns:minmax(0,1fr);gap:8px;align-items:start!important;max-height:none;overflow:visible}
    .alpha-feeds-outputs .outgrid.alpha-one-output{grid-template-columns:minmax(0,max-content) minmax(0,1fr)}
    .alpha-feeds-outputs .outgrid.alpha-one-output .feededit{min-width:0;margin:0}
    @media(max-width:850px){.alpha-feeds-outputs .outgrid.alpha-one-output{grid-template-columns:minmax(0,1fr)}}
    .alpha-feeds-outputs .alpha-feed-server{box-sizing:border-box;max-width:100%;padding:6px;border:1px solid var(--line);background:var(--panel);min-width:0}
    .alpha-feeds-outputs .alpha-feed-server-heading{display:flex;gap:12px;align-items:center;margin-bottom:6px}
    .alpha-feeds-outputs .alpha-feed-server-heading span{color:var(--muted);font-size:11px}
    .alpha-feeds-outputs .alpha-feed-server-cards{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}
    .alpha-feeds-outputs .outcard{flex:none;padding:6px;min-width:0!important;max-width:100%;margin:0!important;box-sizing:border-box}
    .alpha-feeds-outputs .alpha-feed-server-index{display:flex;flex-wrap:wrap;gap:4px;max-height:80px;overflow:auto;margin:4px 0}
    .alpha-feeds-outputs .alpha-feed-server-index button{font-size:11px;min-height:22px;padding:3px 7px}
    .alpha-feeds-outputs .outlabel{gap:4px;flex-wrap:wrap}
    .alpha-feeds-outputs .outlabel span{font-size:11px;white-space:normal}
    .alpha-feeds-outputs .alpha-output-swap{min-width:24px;padding:2px 6px}
    .alpha-feeds-outputs .alpha-output-swap.active{border-color:var(--accent);background:var(--panel3)}
    .alpha-feeds-outputs .feeddivider{margin:8px 0;border-color:var(--line)}
  `;
  document.head.append(style);
  if (tab === 'feed') renderFeed();
})(typeof window !== 'undefined' ? window : globalThis);
