/* Shared Designer connection display and navigation around the established sync
   and read-only import commands. No new network operations are introduced. */
(function (scope) {
  'use strict';
  function displayState(connection, operation, failed) {
    if (operation === 'sync') return 'syncing';
    if (operation === 'check') return 'checking';
    if (operation === 'local') return 'local';
    if (failed) return 'error';
    return ['online', 'offline', 'checking', 'unknown', 'unset'].includes(connection) ? connection : 'unknown';
  }
  function reportFailure(status) {
    const value = String(status || '').toUpperCase();
    return /ERROR|FAILED|PARTIAL|CONFLICT/.test(value) || ['WAIT_REOPEN', 'MEDIA_NOT_READY', 'DEFERRED'].includes(value);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { displayState, reportFailure };
    return;
  }
  const indicator = document.querySelector('#designerConnection080');
  const sync = document.querySelector('#hySyncButton') || [...document.querySelectorAll('header button')].find(button => button.textContent.trim() === 'Синхронизация');
  const dialog = document.querySelector('#modal');
  const body = document.querySelector('#modalBody');
  if (!indicator || !sync || !dialog || !body) return;
  const labels = {
    online: 'Designer · подключён', offline: 'Designer · нет связи', unset: 'Designer · не настроен',
    unknown: 'Designer · не проверен', checking: 'Designer · подключение…', syncing: 'Designer · синхронизация…',
    local: 'Designer · локальный расчёт…', error: 'Designer · ошибка',
  };
  const states = { 'd3: подключён': 'online', 'd3: нет связи': 'offline', 'd3: проверка…': 'checking', 'd3: не проверен': 'unknown', 'd3: не настроен': 'unset' };
  let connection = states[indicator.textContent.trim()] || 'unknown';
  let connectionTitle = indicator.title;
  let operation = null, failed = false, failureDetail = '';
  let currentMode = null, activeBusy = null;
  const preparedModes = new WeakSet();
  const preparedReads = new WeakSet();
  function paint() {
    const state = displayState(connection, operation, failed);
    if (indicator.dataset.alphaDesignerState !== state) indicator.dataset.alphaDesignerState = state;
    if (indicator.textContent !== labels[state]) indicator.textContent = labels[state];
    indicator.title = [connectionTitle, failureDetail].filter(Boolean).join(' · ');
    indicator.setAttribute('aria-label', labels[state] + '. Открыть синхронизацию');
    const inline = body.querySelector('.alpha-sync-inline-status');
    if (inline && inline.textContent !== labels[state]) inline.textContent = labels[state];
  }
  scope.alphaDesignerStatus = {
    connection(state, title) { connection = state; connectionTitle = title; paint(); },
  };
  indicator.onclick = () => {
    if (dialog.open && currentMode?.isConnected) {
      const connect = body.querySelector('#connect050');
      if (connect) connect.open = true;
      body.querySelector('#host310')?.focus();
      return;
    }
    sync.click();
  };
  function button(label, action) {
    const result = document.createElement('button');
    result.type = 'button'; result.textContent = label; result.onclick = action; return result;
  }
  function directionRow(active) {
    const row = document.createElement('div'); row.className = 'row alpha-sync-directions';
    const outbound = button('В Designer', () => sync.click());
    const inbound = button('Из Designer', () => workspaceUI080.openTechnicalImport());
    const compare = button('Сравнить изменения', () => workspaceUI080.openSmartSync());
    for (const [key, control] of [['outbound', outbound], ['inbound', inbound], ['compare', compare]]) {
      control.classList.toggle('active', active === key);
      if (active === key) control.disabled = true;
      row.append(control);
    }
    row.setAttribute('aria-label', 'Направление синхронизации');
    const status = document.createElement('span');
    status.className = 'alpha-sync-inline-status'; status.setAttribute('aria-live', 'polite');
    status.textContent = labels[displayState(connection, operation, failed)];
    row.append(status);
    return row;
  }
  function operationFor(id, mode) {
    if (['probe310','autoRoot043','find043','topology050','feedInventory058','feedSuggest0532','hyReview'].includes(id)) return 'check';
    if (id === 'virtual0534') return 'local';
    if (id === 'all312') {
      if (mode.value === 'feeds' && body.querySelector('#feedMode058')?.value === 'plan') return 'local';
      return mode.hyReviewed ? 'sync' : 'check';
    }
    if (['map310','maps310','timeline310','undo0534'].includes(id)) return 'sync';
    return null;
  }
  function setupOutbound(mode) {
    if (preparedModes.has(mode)) { currentMode = mode; return; }
    activeBusy?.disconnect();
    preparedModes.add(mode);
    currentMode = mode;
    const row = directionRow('outbound');
    body.prepend(row);
    const host = body.querySelector('#host310');
    const connect = body.querySelector('#connect050');
    if (connect && !host?.value.trim()) connect.open = true;
    const log = body.querySelector('#log050');
    const errors = document.createElement('details'); errors.id = 'alphaSyncErrors'; errors.className = 'section alpha-sync-errors';
    const summary = document.createElement('summary'); summary.textContent = 'Журнал ошибок · 0';
    const lines = document.createElement('pre'); lines.textContent = 'Ошибок в текущем сеансе нет.';
    errors.append(summary, lines); log?.after(errors);
    let errorCount = 0;
    mode.addEventListener('hyReport', event => {
      const report = event.detail || {};
      if (report.status === 'BUILD_STARTED') operation = 'sync';
      if (reportFailure(report.status)) {
        failed = true;
        failureDetail = String(report.message || report.status || 'Ошибка');
        errorCount++;
        if (errorCount === 1) lines.textContent = '';
        lines.textContent += '[' + (report.status || 'ERROR') + '] ' + [report.operation, report.phase, report.name, report.layer, report.mapping, report.message].filter(Boolean).join(' · ') + '\n';
        summary.textContent = 'Журнал ошибок · ' + errorCount;
        errors.open = true;
      }
      paint();
    });
    const busy = new MutationObserver(() => {
      for (const control of row.querySelectorAll('button:not(.active)')) control.disabled = mode.disabled;
      if (!mode.disabled) { operation = null; paint(); }
    });
    busy.observe(mode, { attributes: true, attributeFilter: ['disabled'] });
    activeBusy = busy;
  }
  function setupRead(view) {
    const read = body.querySelector(view === 'inbound' ? '#snapRead070' : '#psRead080');
    const report = body.querySelector(view === 'inbound' ? '#snapReport070' : '#psReport080');
    const save = body.querySelector(view === 'inbound' ? '#snapSave070' : '#psExport080');
    const row = body.querySelector('.alpha-sync-directions');
    if (!read || !report || !save || !row || preparedReads.has(read)) return;
    preparedReads.add(read);
    const original = read.onclick;
    read.onclick = async function (...args) {
      operation = 'check'; failed = false; failureDetail = ''; paint();
      for (const control of row.querySelectorAll('button:not(.active)')) control.disabled = true;
      try { return await original.apply(this, args); }
      finally {
        if (read.isConnected && save.disabled) { failed = true; failureDetail = report.textContent.trim() || 'Ошибка чтения'; }
        operation = null;
        for (const control of row.querySelectorAll('button:not(.active)')) control.disabled = false;
        paint();
      }
    };
  }
  function adapt() {
    if (!dialog.open) return;
    const mode = body.querySelector('#mode057');
    if (mode) {
      setupOutbound(mode);
      // The existing sync wizard adds Smart Sync after constructing its body.
      // The shared direction row already provides this same command.
      for (const control of body.querySelectorAll('button')) {
        if (!control.closest('.alpha-sync-directions') && control.textContent.trim() === 'Smart Sync') control.hidden = true;
      }
      return;
    }
    if (currentMode && !currentMode.isConnected) { activeBusy?.disconnect(); currentMode = null; operation = null; paint(); }
    const view = body.querySelector('#snapHost070') ? 'inbound' : body.querySelector('#psHost080') ? 'compare' : null;
    if (view && !body.querySelector('.alpha-sync-directions')) body.prepend(directionRow(view));
    if (view) setupRead(view);
  }
  body.addEventListener('click', event => {
    const control = event.target.closest('button');
    const mode = body.querySelector('#mode057');
    if (!control || !mode || mode.disabled) return;
    const kind = operationFor(control.id, mode);
    if (!kind) return;
    operation = kind; failed = false; failureDetail = ''; paint();
    queueMicrotask(() => { if (!mode.disabled) { operation = null; paint(); } });
  }, true);
  new MutationObserver(adapt).observe(body, { childList: true, subtree: true });
  new MutationObserver(adapt).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  dialog.addEventListener('close', () => { if (!dialog.open) { activeBusy?.disconnect(); currentMode = null; operation = null; paint(); } });
  const style = document.createElement('style');
  style.textContent = `
    body.hybrid #designerConnection080{display:inline-flex!important;align-items:center;gap:6px;max-width:245px;color:var(--text)!important;white-space:nowrap}
    #designerConnection080::before{content:'';width:8px;height:8px;border-radius:50%;background:var(--muted);flex:none}
    #designerConnection080[data-alpha-designer-state="online"]::before{background:var(--good,#65d68a)}
    #designerConnection080:is([data-alpha-designer-state="offline"],[data-alpha-designer-state="unset"],[data-alpha-designer-state="error"])::before{background:var(--bad,#ff8080)}
    #designerConnection080:is([data-alpha-designer-state="checking"],[data-alpha-designer-state="syncing"],[data-alpha-designer-state="local"])::before{background:var(--warn,#e4b85c)}
    #modalBody .alpha-sync-directions{display:flex;flex-wrap:wrap;gap:4px;padding:4px 0 8px;border-bottom:1px solid var(--line);margin-bottom:8px}
    #modalBody .alpha-sync-directions button{flex:1;min-width:110px}
    #modalBody .alpha-sync-inline-status{flex-basis:100%;font-size:11px;color:var(--muted);padding:3px 0}
    #modalBody .alpha-sync-directions button.active{border-color:var(--accent);background:var(--panel3);color:var(--text);opacity:1}
    #modalBody .alpha-sync-errors pre{white-space:pre-wrap;overflow:auto;max-height:180px;background:var(--bg);color:var(--text);padding:8px}
    #modalBody .alpha-sync-errors[open] summary{color:var(--bad,#ff8080)}
    #modalBody :is(#result310,#psReport080){background:var(--bg)!important;color:var(--text)}
  `;
  document.head.append(style);
  paint();
  adapt();
})(typeof window !== 'undefined' ? window : globalThis);
