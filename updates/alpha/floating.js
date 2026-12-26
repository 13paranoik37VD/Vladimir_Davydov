/* Alpha floating tools and context menus. UI geometry is stored independently
   of project geometry and remains local to the experimental application. */
(function (scope) {
  'use strict';

  function constrainedBounds(value, viewport) {
    const width = Math.min(viewport.width, Math.max(Math.min(240, viewport.width), value.width));
    const availableHeight = Math.max(30, viewport.height - viewport.top);
    const height = Math.min(availableHeight, Math.max(Math.min(130, availableHeight), value.height));
    return {
      x: Math.max(0, Math.min(viewport.width - width, value.x)),
      y: Math.max(viewport.top, Math.min(viewport.height - height, value.y)),
      width,
      height,
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { constrainedBounds };
    return;
  }

  const document = scope.document;
  const storageKey = 'd3pb-alpha-floating-tools-v1';
  function readSettings() {
    try { return JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; }
    catch { return {}; }
  }
  function writeSettings(settings) {
    try { localStorage.setItem(storageKey, JSON.stringify(settings)); }
    catch { /* Geometry is optional and never affects the project. */ }
  }
  function viewport() {
    const toolbar = document.querySelector('.toolbar');
    return { width: innerWidth, height: innerHeight - 24, top: Math.ceil(toolbar?.getBoundingClientRect().bottom || 72) };
  }
  function validBounds(bounds) {
    return bounds && ['x', 'y', 'width', 'height'].every(key => Number.isFinite(bounds[key]));
  }

  class FloatingTools {
    constructor() {
      this.tools = new Map();
      this.settings = readSettings();
      this.sequence = 0;
      this.active = null;
      this.hidden = false;
      scope.addEventListener('resize', () => {
        for (const tool of this.tools.values()) this.position(tool, tool.bounds);
      });
    }

    register(id, element, fallback) {
      const heading = element.querySelector('.heading');
      if (!heading) throw Error('Tool heading is missing: ' + id);
      const saved = this.settings[id] || {};
      const tool = {
        id, element, heading, bounds: validBounds(saved.bounds) ? saved.bounds : fallback,
        minimized: saved.minimized === true, pinned: saved.pinned === true, open: saved.open === true, order: 0,
      };
      const createButton = (text, label, action) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = text;
        button.title = label;
        button.setAttribute('aria-label', label);
        button.className = 'alpha-tool-control';
        button.addEventListener('click', event => { event.stopPropagation(); action(); });
        return button;
      };
      const close = createButton('×', 'Закрыть инструмент', () => this.close(id));
      const minimize = createButton('−', 'Свернуть или развернуть инструмент', () => this.minimize(id));
      const pin = createButton('◇', 'Закрепить поверх других инструментов', () => this.pin(id));
      pin.setAttribute('aria-pressed', String(tool.pinned));
      tool.pinButton = pin;
      heading.prepend(close, minimize);
      heading.append(pin);
      element.classList.add('alpha-floating-tool');
      element.classList.toggle('alpha-tool-minimized', tool.minimized);
      element.dataset.alphaTool = id;
      element.hidden = !tool.open;
      element.setAttribute('role', 'region');
      document.body.append(element);
      this.tools.set(id, tool);
      element.addEventListener('pointerdown', () => this.focus(id), true);
      this.drag(tool);
      const observer = new ResizeObserver(() => {
        if (tool.open && !tool.detached && !tool.minimized && !element.hidden) {
          const box = element.getBoundingClientRect();
          if (box.width > 0 && box.height > 0) {
            tool.bounds = { x: box.left, y: box.top, width: box.width, height: box.height };
            this.save(tool);
          }
        }
      });
      observer.observe(element);
      tool.observer = observer;
      this.position(tool, tool.bounds);
      if (tool.open) this.focus(id);
      return tool;
    }

    drag(tool) {
      let drag = null;
      tool.heading.addEventListener('pointerdown', event => {
        if (event.button !== 0 || event.target.closest('button')) return;
        event.preventDefault();
        this.focus(tool.id);
        drag = { id: event.pointerId, x: event.clientX - tool.bounds.x, y: event.clientY - tool.bounds.y };
        tool.heading.setPointerCapture(event.pointerId);
      });
      tool.heading.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;
        this.position(tool, { ...tool.bounds, x: event.clientX - drag.x, y: event.clientY - drag.y });
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        tool.heading.addEventListener(type, event => {
          if (drag?.id !== event.pointerId) return;
          drag = null;
          this.save(tool);
        });
      }
    }

    position(tool, bounds) {
      tool.bounds = constrainedBounds(bounds, viewport());
      const { x, y, width, height } = tool.bounds;
      if (tool.detached) return;
      Object.assign(tool.element.style, {
        left: x + 'px', top: y + 'px', width: width + 'px', height: (tool.minimized ? 30 : height) + 'px',
      });
    }

    updateOrder() {
      const arranged = [...this.tools.values()].sort((a, b) => a.order - b.order);
      arranged.forEach((tool, i) => { tool.element.style.zIndex = String((tool.pinned ? 7200 : 7100) + i); });
    }

    focus(id) {
      const tool = this.tools.get(id);
      if (!tool || !tool.open) return;
      this.active = id;
      tool.order = ++this.sequence;
      for (const entry of this.tools.values()) entry.element.classList.toggle('alpha-tool-active', entry === tool);
      this.updateOrder();
      scope.dispatchEvent(new Event('alpha-workspace-change'));
    }

    open(id) {
      const tool = this.tools.get(id);
      if (!tool) return;
      // Offset coincident title bars on first open, preserving saved layouts.
      if (!tool.open && !tool.detached && !this.restoring) {
        const others = [...this.tools.values()].filter(item => item.open && !item.detached);
        for (let i = 0; i < others.length; i++) {
          const {x, y} = tool.bounds;
          if (!others.some(item => Math.abs(item.bounds.x - x) < 20 && Math.abs(item.bounds.y - y) < 20)) break;
          tool.bounds = {...tool.bounds, x: x + 24, y: y + 28};
        }
      }
      tool.open = true;
      tool.minimized = false;
      tool.element.hidden = false;
      tool.element.classList.remove('alpha-tool-minimized');
      this.setHidden(false);
      this.position(tool, tool.bounds);
      this.focus(id);
      this.save(tool);
    }

    close(id) {
      const tool = this.tools.get(id);
      if (!tool) return;
      if (tool.element.contains(document.activeElement)) document.activeElement.blur();
      tool.open = false;
      tool.element.hidden = true;
      this.save(tool);
    }

    closeAll() { for (const id of this.tools.keys()) this.close(id); }

    unregister(id, preserveSettings = false) {
      const tool = this.tools.get(id);
      if (!tool) return;
      tool.observer?.disconnect();
      tool.element.remove();
      this.tools.delete(id);
      if (!preserveSettings) {
        delete this.settings[id];
        writeSettings(this.settings);
      }
      this.updateOrder();
    }

    minimize(id) {
      const tool = this.tools.get(id);
      if (tool.element.contains(document.activeElement)) document.activeElement.blur();
      tool.minimized = !tool.minimized;
      tool.element.classList.toggle('alpha-tool-minimized', tool.minimized);
      this.position(tool, tool.bounds);
      this.save(tool);
    }

    pin(id) {
      const tool = this.tools.get(id);
      tool.pinned = !tool.pinned;
      tool.pinButton.setAttribute('aria-pressed', String(tool.pinned));
      this.updateOrder();
      this.save(tool);
    }

    setHidden(hidden) {
      this.hidden = hidden;
      document.body.classList.toggle('alpha-tools-hidden', hidden);
      scope.dispatchEvent(new Event('alpha-workspace-change'));
    }

    capture() {
      return { hidden: this.hidden, active: this.active, tools: Object.fromEntries([...this.tools].map(([id, tool]) => [id, {
        bounds: { ...tool.bounds }, pinned: tool.pinned, open: tool.open, minimized: tool.minimized, order: tool.order, detached: !!tool.detached, native: tool.native ? { ...tool.native } : null, mappingTarget: tool.mappingTarget || null, layerTarget: tool.layerTarget || null,
      }])) };
    }

    restore(snapshot, createMissing) {
      const entries = snapshot?.tools || {};
      for (const [id, item] of Object.entries(entries)) {
        if (validBounds(item?.bounds)) this.settings[id] = { bounds: { ...item.bounds }, pinned: !!item.pinned, open: !!item.open, minimized: !!item.minimized };
      }
      createMissing?.();
      for (const [id, tool] of this.tools) {
        const item = entries[id];
        if (tool.element.contains(document.activeElement)) document.activeElement.blur();
        tool.open = item?.open === true;
        tool.minimized = item?.minimized === true;
        tool.pinned = item?.pinned === true;
        tool.order = Number.isFinite(item?.order) ? item.order : 0;
        tool.element.hidden = !tool.open;
        tool.element.classList.toggle('alpha-tool-minimized', tool.minimized);
        tool.pinButton.setAttribute('aria-pressed', String(tool.pinned));
        this.position(tool, validBounds(item?.bounds) ? item.bounds : tool.bounds);
        this.save(tool);
      }
      this.sequence = Math.max(0, ...[...this.tools.values()].map(tool => tool.order));
      this.active = this.tools.get(snapshot?.active)?.open ? snapshot.active : null;
      for (const tool of this.tools.values()) tool.element.classList.toggle('alpha-tool-active', tool.id === this.active);
      this.setHidden(snapshot?.hidden === true);
      this.updateOrder();
    }

    save(tool) {
      this.settings[tool.id] = { bounds: tool.bounds, pinned: tool.pinned, open: tool.open, minimized: tool.minimized, detached: !!tool.detached, native: tool.native || null };
      writeSettings(this.settings);
      scope.dispatchEvent(new Event('alpha-workspace-change'));
    }
  }

  class ContextMenu {
    constructor() {
      this.panels = [];
      document.addEventListener('pointerdown', event => {
        if (!this.panels.some(panel => panel.contains(event.target))) this.close();
      }, true);
      scope.addEventListener('keydown', event => {
        if (event.key === 'Escape' && this.panels.length) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.close();
        }
      }, true);
      scope.addEventListener('resize', () => this.close());
    }

    close(depth = 0) {
      for (const panel of this.panels.splice(depth)) panel.remove();
    }

    open(items, x, y, depth = 0, parent = null) {
      this.close(depth);
      const panel = document.createElement('div');
      panel.className = 'alpha-context-menu';
      panel.setAttribute('role', 'menu');
      items.forEach(item => {
        if (!item) {
          const divider = document.createElement('hr');
          panel.append(divider);
          return;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('role', 'menuitem');
        button.textContent = item.label;
        if (item.children) {
          button.setAttribute('aria-haspopup', 'menu');
          const arrow = document.createElement('span');
          arrow.textContent = '›';
          button.append(arrow);
          const showChildren = () => {
            const rect = button.getBoundingClientRect();
            this.open(item.children(), rect.right, rect.top, depth + 1, rect);
          };
          button.addEventListener('pointerenter', showChildren);
          button.addEventListener('click', showChildren);
        } else {
          button.addEventListener('pointerenter', () => this.close(depth + 1));
          button.addEventListener('click', () => { this.close(); item.action(); });
        }
        panel.append(button);
      });
      document.body.append(panel);
      this.panels[depth] = panel;
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      if (parent && x + width > innerWidth) x = parent.left - width;
      panel.style.left = Math.max(0, Math.min(innerWidth - width, x)) + 'px';
      panel.style.top = Math.max(0, Math.min(innerHeight - height, y)) + 'px';
    }
  }

  const style = document.createElement('style');
  style.textContent = `
    body .alpha-inspector-fallback { display:none!important }
    body.alpha-floating-stage #splitLeft,body.alpha-floating-stage #splitRight { display:none!important }
    body.alpha-floating-stage .workspace .center { flex:1 1 100%;min-width:0;width:100% }
    body.hybrid .alpha-floating-tool { position:fixed;display:flex!important;flex-direction:column;min-width:240px;min-height:130px;overflow:hidden;resize:both;background:var(--panel);border:1px solid var(--line-strong);border-radius:var(--radius-window);box-shadow:0 6px 22px #0007 }
    body.hybrid .alpha-floating-tool[hidden] { display:none!important }
    body.alpha-tools-hidden .alpha-floating-tool { visibility:hidden }
    body.hybrid .alpha-floating-tool.alpha-tool-active { border-color:var(--accent) }
    body.hybrid .alpha-floating-tool .heading { display:flex;align-items:center;gap:4px;padding:4px 6px;height:30px;flex-shrink:0;background:var(--panel2);cursor:move;user-select:none;text-transform:none;letter-spacing:0;border-bottom:1px solid var(--line) }
    body.hybrid .alpha-tool-control { min-height:19px;height:19px;padding:0 5px;font-size:12px;line-height:16px;border-radius:var(--radius-control);flex-shrink:0 }
    body.hybrid .alpha-tool-control:last-child { margin-left:auto }
    body.hybrid .alpha-tool-control[aria-pressed=true] { color:var(--text-bright);border-color:var(--accent);background:var(--surface-active) }
    body.hybrid .alpha-floating-tool.alpha-tool-minimized { height:30px!important;min-height:30px;resize:none }
    .alpha-tool-minimized > :not(.heading) { display:none!important }
    .alpha-floating-tool #tree,.alpha-floating-tool #inspector,.alpha-floating-tool .alpha-inspector-body { flex:1;min-height:0;overflow:auto }
    body.hybrid .alpha-object-editor .alpha-inspector-body .section { margin:0;padding:8px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:var(--panel) }
    body.hybrid .alpha-object-editor .alpha-inspector-body input:not([type=checkbox],[type=range],[type=color]) { background:var(--bg);border:1px solid var(--line);border-radius:var(--radius-control);min-height:26px }
    body.hybrid .alpha-floating-tool .inspector024 { background:var(--panel2);border-color:var(--line);color:var(--text) }
    body.hybrid .alpha-floating-tool .tree-row.active { box-shadow:inset 2px 0 var(--selection) }
    .alpha-context-menu { position:fixed;z-index:8000;max-height:calc(100vh - 8px);overflow:auto;min-width:180px;padding:3px;background:var(--panel2);border:1px solid var(--line-strong);border-radius:var(--radius-control);box-shadow:0 6px 18px #0007 }
    body.hybrid .alpha-context-menu button { display:flex;align-items:center;justify-content:space-between;width:100%;min-height:25px;padding:4px 7px;background:transparent;color:var(--text);border:0;text-align:left;white-space:nowrap }
    .alpha-context-menu hr { margin:3px 4px;border:0;border-top:1px solid var(--line) }
  `;
  document.head.append(style);
  scope.AlphaFloatingTools = FloatingTools;
  scope.AlphaContextMenu = ContextMenu;
})(typeof window !== 'undefined' ? window : globalThis);
