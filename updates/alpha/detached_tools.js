/* Native windows show the live editor DOM in the same project context. The
   original controls, events and history remain owned by the main editor. */
(function (scope) {
  'use strict';
  const manager = scope.alphaStageTools?.tools;
  if (!manager || (!scope.webkit?.messageHandlers?.d3pbNative && !scope.chrome?.webview)) return;
  const detached = new Map();
  const isMapping = id => id === 'mapping' || id.startsWith('mapping:');
  const supported = id => id.startsWith('form:') || id === 'objects' || id === 'layers' || id === 'check' || id === 'projection' || id === 'calibration' || isMapping(id) || scope.alphaSpecialist?.supports(id) || id.startsWith('object:');
  function send(entry, kind, value = {}) {
    try {
      const channel = entry.popup.webkit?.messageHandlers?.d3pbNative || entry.popup.chrome?.webview;
      if (!channel) throw Error('Канал нативного окна недоступен.');
      channel.postMessage({ kind, ...value });
    }
    catch (error) { say('Нативное окно: ' + error.message, 'warn'); }
  }
  function query(selector) {
    const main = document.querySelector(selector);
    if (main) return main;
    for (const entry of detached.values()) {
      const match = entry.tool.element.matches(selector) ? entry.tool.element : entry.tool.element.querySelector(selector);
      if (match) return match;
      try { const other = entry.popup.document.querySelector(selector); if (other) return other; } catch {}
    }
    return null;
  }
  function queryAll(selector) {
    const matches = [...document.querySelectorAll(selector)];
    for (const entry of detached.values()) {
      try { matches.push(...entry.popup.document.querySelectorAll(selector)); } catch {}
    }
    return [...new Set(matches)];
  }
  function decorate(tool) {
    if (!supported(tool.id) || tool.detachButton) return;
    const button = document.createElement('button'); button.type = 'button'; button.className = 'alpha-tool-control'; button.dataset.alphaDetach = '1';
    button.textContent = '⇱'; button.title = 'Вынести инструмент в отдельное окно'; button.setAttribute('aria-label', button.title);
    button.onclick = event => { event.stopPropagation(); if (detached.has(tool.id)) dock(tool.id); else detach(tool.id); };
    tool.heading.append(button); tool.detachButton = button;
  }
  const previousRegister = manager.register.bind(manager);
  manager.register = function (...args) { const tool = previousRegister(...args); decorate(tool); return tool; };
  for (const tool of manager.tools.values()) decorate(tool);
  const previousOpen = manager.open.bind(manager);
  const previousClose = manager.close.bind(manager);
  const previousUnregister = manager.unregister.bind(manager);
  const previousPin = manager.pin.bind(manager);
  const previousMinimize = manager.minimize.bind(manager);
  const previousHidden = manager.setHidden.bind(manager);
  manager.open = function (id) {
    previousOpen(id);
    const entry = detached.get(id);
    if (entry) send(entry, 'alphaToolFocus');
  };
  manager.close = function (id) {
    if (detached.has(id)) {
      if (isMapping(id) || scope.alphaSpecialist?.supports(id)) return previousClose(id);
      dock(id);
    }
    return previousClose(id);
  };
  manager.unregister = function (id, preserve) { if (detached.has(id)) dock(id); return previousUnregister(id, preserve); };
  manager.pin = function (id) {
    previousPin(id);
    const entry = detached.get(id);
    if (entry) send(entry, 'alphaToolPin', { pinned: entry.tool.pinned });
  };
  manager.minimize = function (id) {
    previousMinimize(id);
    const entry = detached.get(id);
    if (entry) send(entry, 'alphaToolMinimize', { minimized: entry.tool.minimized });
  };
  manager.setHidden = function (hidden) {
    previousHidden(hidden);
    for (const entry of detached.values()) send(entry, 'alphaToolVisibility', { visible: !hidden });
  };
  function childKeys(entry, event) {
    const input = event.target?.matches?.('input,textarea,select,[contenteditable=true]');
    const command = event.metaKey || event.ctrlKey;
    if (command && event.key.toLowerCase() === 's') {
      event.preventDefault(); scope.alphaNumeric?.finish(); document.querySelector('#save')?.click(); return;
    }
    if (input || event.isComposing || event.defaultPrevented) return;
    if (entry.tool.id === 'objects' || entry.tool.id.startsWith('object:')) {
      if (command && event.key.toLowerCase() === 'd' && !event.shiftKey && tab === 'stage') { event.preventDefault(); scope.alphaDetached?.query('#duplicate')?.click(); return; }
      scope.alphaObjectSelection?.deleteShortcut(event);
      if (event.defaultPrevented) return;
    }
    if (command && event.key.toLowerCase() === 'z') {
      event.preventDefault(); event.shiftKey ? redo() : undo(); return;
    }
    if (event.key === 'Tab' && !event.shiftKey && !command && !event.altKey) {
      event.preventDefault(); manager.setHidden(!manager.hidden); return;
    }
    if (isMapping(entry.tool.id) && (event.key === 'Escape' || event.key.startsWith('Arrow'))) {
      event.preventDefault();
      document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: event.key, shiftKey: event.shiftKey, altKey: event.altKey }));
    }
  }
  function attachDocument(entry) {
    const popup = entry.popup, doc = popup.document;
    if (!doc.body) return;
    doc.title = entry.title;
    doc.documentElement.lang = 'ru';
    doc.body.className = 'hybrid alpha-external-window';
    if (!doc.querySelector('#alpha-external-style')) {
      const base = doc.createElement('base'); base.href = location.origin + '/'; doc.head.append(base);
      for (const style of document.head.querySelectorAll('style,link[rel="stylesheet"]')) doc.head.append(doc.importNode(style, true));
      const style = doc.createElement('style'); style.id = 'alpha-external-style';
      style.textContent = `
        html,body.alpha-external-window{margin:0;width:100%;height:100%;min-height:0;overflow:hidden;background:var(--bg);color:var(--text)}
        body.alpha-external-window{display:flex;flex-direction:column}
        body.alpha-external-window .alpha-floating-tool{display:flex!important;position:static!important;inset:auto!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;border:0!important;border-radius:0!important;resize:none!important;box-shadow:none!important;flex:1;visibility:visible!important}
        body.alpha-external-window .alpha-floating-tool .heading{cursor:default}
        body.alpha-external-window .alpha-floating-tool .heading button:is([aria-label="Закрыть инструмент"],[aria-label="Свернуть или развернуть инструмент"],[aria-label="Развернуть или восстановить Mapping"]){display:none!important}
        body.alpha-external-window .alpha-tool-minimized{height:100%!important;min-height:0}
      `;
      doc.head.append(style);
    }
    if (entry.tool.element.ownerDocument !== doc) doc.body.append(doc.adoptNode(entry.tool.element));
    else if (!doc.body.contains(entry.tool.element)) doc.body.append(entry.tool.element);
    scope.alphaNumeric?.attach(popup);
    scope.alphaLocale?.attach(doc);
    if (!entry.listening) {
      entry.listening = true;
      popup.addEventListener('focus', () => manager.focus(entry.tool.id));
      popup.addEventListener('keydown', event => childKeys(entry, event));
      popup.alphaRequestClose = () => { manager.close(entry.tool.id); return true; };
    }
  }
  function detach(id, frame = null) {
    const tool = manager.tools.get(id);
    if (!tool || !supported(id) || detached.has(id)) return;
    const width = Math.max(300, Math.round(tool.bounds.width)), height = Math.max(220, Math.round(tool.bounds.height));
    const popup = scope.open('', 'd3pb-alpha-' + encodeURIComponent(id), 'popup=yes,width=' + width + ',height=' + height);
    if (!popup) { say('Не удалось открыть отдельное окно.', 'warn'); return; }
    const label = [...tool.heading.childNodes].filter(node => node.nodeType === Node.TEXT_NODE || node.tagName === 'SPAN').map(node => node.textContent).join(' ').trim();
    const entry = { popup, tool, title: label || 'D3 Project Builder Alpha', listening: false };
    detached.set(id, entry); tool.detached = true; tool.native = frame || tool.native || null;
    tool.detachButton.textContent = '↙'; tool.detachButton.title = 'Вернуть инструмент в главное окно'; tool.detachButton.setAttribute('aria-label', tool.detachButton.title);
    manager.save(tool);
    try {
      attachDocument(entry);
      popup.addEventListener('load', () => { if (detached.has(id)) attachDocument(entry); });
      send(entry, 'alphaToolConfigure', { id, title: entry.title, frame: tool.native, pinned: tool.pinned, minimized: tool.minimized });
      manager.focus(id);
      blockExternal();
      if (manager.hidden) send(entry, 'alphaToolVisibility', { visible: false });
    } catch (error) {
      dock(id);
      say('Не удалось перенести редактор: ' + error.message, 'warn');
    }
  }
  function dock(id, closeWindow = true) {
    const entry = detached.get(id);
    if (!entry) return;
    const { tool, popup } = entry;
    scope.alphaNumeric?.finish();
    detached.delete(id);
    document.body.append(document.adoptNode(tool.element));
    tool.detached = false;
    tool.detachButton.textContent = '⇱'; tool.detachButton.title = 'Вынести инструмент в отдельное окно'; tool.detachButton.setAttribute('aria-label', tool.detachButton.title);
    manager.position(tool, tool.bounds);
    manager.save(tool);
    if (closeWindow) { try { popup.close(); } catch {} }
  }
  scope.alphaDetached = {
    query, queryAll, dock,
    nativeGeometry(id, frame) {
      const entry = detached.get(id);
      if (!entry) return;
      entry.tool.native = frame;
      if (typeof frame.minimized === 'boolean') {
        entry.tool.minimized = frame.minimized;
        entry.tool.element.classList.toggle('alpha-tool-minimized', frame.minimized);
      }
      manager.save(entry.tool);
    },
    prepare(snapshot) {
      for (const id of [...detached.keys()]) if (!snapshot.tools[id]?.open || !snapshot.tools[id]?.detached) dock(id);
    },
    restore(snapshot) {
      for (const [id, value] of Object.entries(snapshot.tools || {})) {
        if (!value.open || !value.detached || !supported(id)) continue;
        const existing = detached.get(id);
        if (existing) send(existing, 'alphaToolConfigure', { id, title: existing.title, frame: value.native, pinned: !!value.pinned, minimized: !!value.minimized });
        else detach(id, value.native);
      }
    },
  };
  const blockExternal = () => {
    const blocking = !!document.querySelector('.home300[open]') || (!!document.querySelector('#modal[open]') && !scope.alphaLegacyDialog?.isFloating());
    for (const entry of detached.values()) {
      try {
        if (blocking && entry.popup.document.hasFocus()) send(entry, 'alphaToolMainFocus');
        entry.popup.document.body.inert = blocking;
      } catch {}
    }
  };
  for (const dialog of document.querySelectorAll('#modal,.home300')) new MutationObserver(blockExternal).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  setInterval(() => { for (const [id, entry] of detached) if (entry.popup.closed) dock(id, false); }, 1000);
})(typeof window !== 'undefined' ? window : globalThis);
