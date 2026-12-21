/* Non-modal physical calibration tools retain the original local/remote
   operation handlers. Stale scene geometry and active physical operations
   are guarded when Stage and the editor are visible together. */
(function (scope) {
  'use strict';
  const manager = scope.alphaStageTools?.tools;
  if (!manager) return;
  const sessions = new Map();
  const openers = { 'specialist:universal': () => workspaceUI080.openUniversalCal(), 'specialist:ice': () => document.querySelector('#iceStudio0528')?.click() };
  let authorized = null, activeOperation = null;
  const previousChange = change, previousCheckpoint = checkpoint, previousSetProject = setProject;
  const previousUndo = undo, previousRedo = redo, previousRender = renderAll;
  const previousClose = manager.close.bind(manager), previousCloseAll = manager.closeAll.bind(manager), previousHome = openHome300;
  const previousSave = scope.d3pbNativeSave051;
  function blocksScene() { return !!activeOperation || [...sessions.values()].some(session => session.blocking()); }
  function guardMutation() {
    if (!authorized && blocksScene()) {
      const message = 'Заверши операцию физической калибровки или останови крестик перед изменением проекта.';
      say(message, 'warn'); throw Error(message);
    }
  }
  change = function (...args) { guardMutation(); return previousChange.apply(this, args); };
  checkpoint = function (...args) { guardMutation(); return previousCheckpoint.apply(this, args); };
  setProject = function (...args) { guardMutation(); return previousSetProject.apply(this, args); };
  undo = function (...args) { if (blocksScene()) { say('Заверши физическую калибровку перед Undo.', 'warn'); return; } return previousUndo.apply(this, args); };
  redo = function (...args) { if (blocksScene()) { say('Заверши физическую калибровку перед Redo.', 'warn'); return; } return previousRedo.apply(this, args); };
  document.querySelector('#undo').onclick = undo; document.querySelector('#redo').onclick = redo;
  function valid(session) { return session.owner === project && session.revision === revision; }
  function showState(session) {
    const stale = !valid(session);
    session.notice.hidden = !stale;
    session.body.inert = stale;
    session.ok.disabled = stale || session.blocking();
    session.reload.hidden = !stale;
  }
  renderAll = function (...args) {
    const result = previousRender.apply(this, args);
    for (const session of sessions.values()) if (session !== authorized) showState(session);
    return result;
  };
  function finishClose(session) {
    if (!sessions.has(session.id)) return;
    session.shell.open = false;
    session.shell.dispatchEvent(new Event('close'));
    scope.alphaDetached?.dock(session.id);
    previousClose(session.id);
    manager.unregister(session.id, true);
    sessions.delete(session.id);
  }
  function decision(session) {
    if (session.blocking() || activeOperation === session) { say('Заверши текущую операцию или останови крестик.', 'warn'); return Promise.resolve('cancel'); }
    if (!session.dirty()) return Promise.resolve('clean');
    const dialog = document.querySelector('#modal');
    return new Promise(resolve => {
      let decided = false;
      function finish(result) { decided = true; dialog.close(); queueMicrotask(() => resolve(result)); }
      modal('Несохранённая калибровка', '<p>' + safe(session.title.textContent) + ' · Сохранить изменения плана?</p><button id="alphaCalDiscard" type="button">Отменить изменения</button>', () => {
        if (!valid(session)) return false;
        session.save();
        if (session.dirty()) return false;
        finish('save'); return false;
      }, 'Сохранить');
      document.querySelector('#modalOK').disabled = !valid(session);
      document.querySelector('#alphaCalDiscard').onclick = () => finish('discard');
      const closed = () => {
        if (dialog.open) return;
        dialog.removeEventListener('close', closed);
        if (!decided) resolve('cancel');
      };
      dialog.addEventListener('close', closed);
    });
  }
  async function closeSession(session) {
    const result = await decision(session);
    if (result === 'cancel') return false;
    finishClose(session); return true;
  }
  async function settle(entries, close) {
    for (const session of entries) {
      const result = await decision(session);
      if (result === 'cancel') return false;
      if (close || result === 'discard') finishClose(session);
    }
    return true;
  }
  function create(id, label, owner) {
    if (sessions.has(id)) { manager.open(id); return null; }
    if (document.querySelector('#modal[open] #universalMode090')) document.querySelector('#modal').close();
    const host = document.createElement('section');
    const heading = document.createElement('div'); heading.className = 'heading';
    const title = document.createElement('span'); title.textContent = label; heading.append(title);
    const shell = document.createElement('section'); shell.className = 'alpha-specialist-shell'; shell.open = false;
    const notice = document.createElement('p'); notice.className = 'alpha-specialist-stale'; notice.hidden = true;
    notice.textContent = 'Проект изменился после открытия калибровки. Обнови редактор перед следующей операцией.';
    const body = document.createElement('div'); body.className = 'alpha-specialist-body';
    const error = document.createElement('p'); error.className = 'alpha-specialist-error'; error.setAttribute('role', 'alert');
    const footer = document.createElement('div'); footer.className = 'row alpha-specialist-footer';
    const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = 'Закрыть';
    const reload = document.createElement('button'); reload.type = 'button'; reload.textContent = 'Обновить редактор'; reload.hidden = true;
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'primary';
    footer.append(cancel, reload, ok); shell.append(notice, body, error, footer); host.append(heading, shell);
    const aliases = new Map([['#modal', shell], ['#modalBody', body], ['#modalTitle', title], ['#modalOK', ok], ['#modalCancel', cancel], ['#modalError010', error]]);
    let session;
    function query(selector) {
      if (aliases.has(selector)) return aliases.get(selector);
      for (const [prefix, node] of aliases) if (selector.startsWith(prefix + ' ')) return node.querySelector(selector.slice(prefix.length + 1));
      return shell.querySelector(selector) || scope.alphaDetached?.query(selector) || document.querySelector(selector);
    }
    function queryAll(selector) {
      if (aliases.has(selector)) return [aliases.get(selector)];
      for (const [prefix, node] of aliases) if (selector.startsWith(prefix + ' ')) return [...node.querySelectorAll(selector.slice(prefix.length + 1))];
      return [...shell.querySelectorAll(selector)];
    }
    session = {
      id, owner, revision, title, shell, notice, body, error, ok, reload, query, queryAll,
      dirty: () => false, save: () => {}, blocking: () => false,
      configure(value) { Object.assign(session, value); },
      assertValid() { if (!valid(session)) throw Error('Проект изменился. Обнови редактор калибровки.'); },
      begin() {
        if (activeOperation || [...sessions.values()].some(other => other !== session && other.blocking())) { say('Другая операция калибровки ещё выполняется.', 'warn'); return false; }
        if (!valid(session)) { showState(session); return false; }
        activeOperation = session; return true;
      },
      end() { if (activeOperation === session) activeOperation = null; showState(session); },
      change(fn) {
        session.assertValid();
        if (activeOperation && activeOperation !== session || [...sessions.values()].some(other => other !== session && other.blocking())) throw Error('Выполняется другая калибровка.');
        authorized = session;
        try { const result = change(fn); session.revision = revision; return result; }
        finally { authorized = null; showState(session); }
      },
      modal(label, html, action, confirmText = 'OK') {
        title.textContent = label; body.innerHTML = html; error.textContent = ''; ok.textContent = confirmText; ok.hidden = !action;
        cancel.textContent = 'Закрыть'; cancel.onclick = () => closeSession(session);
        ok.onclick = () => {
          try { error.textContent = ''; if (!action) { void closeSession(session); return; } session.assertValid(); if (action() !== false) finishClose(session); }
          catch (failure) { error.textContent = failure.message || String(failure); say(error.textContent, 'warn'); }
        };
        shell.open = true; body.scrollTop = 0;
        manager.open(id); showState(session);
      },
    };
    session.tool = manager.register(id, host, { x: 45, y: 120, width: Math.min(780, innerWidth - 60), height: Math.min(700, innerHeight - 160) });
    sessions.set(id, session);
    shell.close = () => {
      shell.open = false;
      queueMicrotask(() => { if (!shell.open && sessions.has(id)) { shell.open = true; void closeSession(session); } });
    };
    reload.onclick = async () => { if (await closeSession(session)) openers[id](); };
    return session;
  }
  manager.close = function (id) {
    const session = sessions.get(id);
    return session ? closeSession(session) : previousClose(id);
  };
  manager.closeAll = function () {
    if (!sessions.size) return previousCloseAll();
    return settle([...sessions.values()], true).then(accepted => { if (accepted) previousCloseAll(); });
  };
  openHome300 = async function (...args) {
    if (args[0] === true || !sessions.size) return previousHome.apply(this, args);
    if (blocksScene()) { say('Заверши физическую калибровку перед сменой проекта.', 'warn'); return false; }
    if (await settle([...sessions.values()], true)) return previousHome.apply(this, args);
    return false;
  };
  scope.d3pbNativeSave051 = async function () {
    if (blocksScene()) { say('Останови физическую калибровку перед выходом.', 'warn'); return false; }
    if (!await settle([...sessions.values()], false)) return 'cancelled';
    return previousSave();
  };
  scope.alphaSpecialist = {
    create, blocksScene, supports: id => Object.hasOwn(openers, id),
    restoreTools(snapshot) { for (const [id, state] of Object.entries(snapshot.tools || {})) if (state.open && openers[id] && !sessions.has(id)) openers[id](); },
    guardLayout(snapshot, callback) {
      const closing = [...sessions.values()].filter(session => !snapshot.tools[session.id]?.open);
      if (!closing.length) return callback();
      return settle(closing, true).then(accepted => { if (accepted) callback(); });
    },
  };
  const style = document.createElement('style'); style.textContent = `
    .alpha-specialist-shell{display:flex;flex-direction:column;flex:1;min-height:0;gap:4px;padding:6px;overflow:hidden}
    .alpha-specialist-body{overflow:auto;min-height:0;flex:1;background:var(--panel)}
    .alpha-specialist-body .section{border-color:var(--line);background:var(--panel)}
    .alpha-specialist-footer{display:flex;justify-content:flex-end;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:6px}
    .alpha-specialist-error{color:#d88b8b;margin:0;font-size:12px}.alpha-specialist-error:empty{display:none}
    .alpha-specialist-stale{color:#e2c36b;margin:0;padding:6px;border:1px solid var(--line)}
  `; document.head.append(style);
})(typeof window !== 'undefined' ? window : globalThis);
