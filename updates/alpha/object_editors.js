/* One independent legacy-backed inspector per project object. Only the active
   instance exposes the original DOM IDs to the legacy command handlers. */
(function (scope) {
  'use strict';

  function editorKey(projectId, objectId) {
    return 'object:' + encodeURIComponent(projectId) + ':' + encodeURIComponent(objectId);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { editorKey };
    return;
  }

  function nodesWithIds(root) {
    return [root, ...root.querySelectorAll('[id]')];
  }

  function deactivate(root, prefix) {
    for (const node of nodesWithIds(root)) {
      if (!node.id) continue;
      if (!node.dataset.alphaOriginalId) node.dataset.alphaOriginalId = node.id;
      node.id = prefix + node.dataset.alphaOriginalId;
    }
  }

  function activate(root) {
    for (const node of nodesWithIds(root)) {
      if (!node.dataset.alphaOriginalId) continue;
      node.id = node.dataset.alphaOriginalId;
      delete node.dataset.alphaOriginalId;
    }
  }

  class ObjectEditors {
    constructor(tools, legacyAside) {
      this.tools = tools;
      this.entries = new Map();
      this.sequence = 0;
      this.fallback = legacyAside.querySelector('#inspector');
      this.activeRoot = this.fallback;
      this.revision = -1;
      this.projectRef = null;
      this.inspectorRender = renderInspector;
      this.inRender = false;
      legacyAside.classList.add('alpha-inspector-fallback');
      legacyAside.hidden = true;
      document.body.append(legacyAside);
      // All inherited renderers continue to query #inspector in the active
      // instance, including projection, lens profiles, media and calibration.
      renderInspector = () => this.render();
    }

    setRoot(root) {
      if (root === this.activeRoot) return;
      deactivate(this.activeRoot, this.activeRoot.dataset.alphaPrefix || 'alpha-fallback-');
      activate(root);
      this.activeRoot = root;
    }

    current(key) {
      const entry = this.entries.get(key);
      return entry && entry.projectId === project.projectId300 && project.objects.find(object => object.id === entry.objectId);
    }

    create(object) {
      const key = editorKey(project.projectId300, object.id);
      const existing = this.entries.get(key);
      if (existing) return existing;
      const index = this.entries.size;
      const prefix = 'alpha-object-' + (++this.sequence) + '-';
      const aside = document.createElement('aside');
      aside.className = 'right alpha-object-editor';
      const heading = document.createElement('div');
      heading.className = 'heading';
      const title = document.createElement('span');
      title.textContent = object.name;
      heading.append(title);
      const body = document.createElement('div');
      body.className = 'alpha-inspector-body';
      body.id = prefix + 'inspector';
      body.dataset.alphaPrefix = prefix;
      body.dataset.alphaOriginalId = 'inspector';
      aside.append(heading, body);
      const entry = { key, projectId: project.projectId300, objectId: object.id, body, title, aside };
      this.entries.set(key, entry);
      const legacyBounds = this.tools.settings.inspector?.bounds;
      const width = 340;
      const fallback = legacyBounds && index === 0 ? legacyBounds : {
        x: Math.max(12, innerWidth - width - 18 - (index % 3) * (width + 10)),
        y: 120 + (index % 4) * 30,
        width, height: 580,
      };
      this.tools.register(key, aside, fallback);
      // Switch the command context before the existing field/event listeners
      // run. Changing focus never rebuilds or discards another editor's fields.
      const context = event => {
        if (event.target.closest('.alpha-tool-control')) return;
        this.focus(key);
      };
      for (const type of ['pointerdown', 'focusin', 'click', 'input', 'change']) {
        aside.addEventListener(type, context, true);
      }
      return entry;
    }

    open(object) {
      if (!object) return;
      const entry = this.create(object);
      this.tools.open(entry.key);
      this.focus(entry.key);
      this.render();
    }

    focus(key) {
      const object = this.current(key);
      if (!object) return;
      const entry = this.entries.get(key);
      this.setRoot(entry.body);
      const groupChanged = projectionSelection.size > (object.type === 'projector' ? 1 : 0) ||
        (object.type === 'projector' && !projectionSelection.has(object.id));
      projectionSelection = object.type === 'projector' ? new Set([object.id]) : new Set();
      if (selected !== object.id || groupChanged) {
        selected = object.id;
        renderTree();
        draw();
      }
    }

    restoreOpenEditors() {
      for (const object of project.objects) {
        const key = editorKey(project.projectId300, object.id);
        if (this.tools.settings[key]?.open && !this.entries.has(key)) this.create(object);
      }
    }

    removeStale() {
      for (const [key, entry] of this.entries) {
        if (this.current(key)) continue;
        if (this.activeRoot === entry.body) this.setRoot(this.fallback);
        this.tools.unregister(key, entry.projectId !== project.projectId300);
        this.entries.delete(key);
      }
    }

    render() {
      if (this.inRender) return;
      this.inRender = true;
      const sceneSelection = selected;
      const sceneProjectors = projectionSelection;
      try {
        this.removeStale();
        this.restoreOpenEditors();
        const changed = this.revision !== revision || this.projectRef !== project;
        const active = sceneSelection && this.entries.get(editorKey(project.projectId300, sceneSelection));
        for (const [key, entry] of this.entries) {
          const object = this.current(key);
          if (!object) continue;
          entry.title.textContent = object.name;
          const tool = this.tools.tools.get(key);
          if (!tool?.open || (!changed && entry !== active && entry.body.childElementCount)) continue;
          selected = object.id;
          projectionSelection = object.type === 'projector' ? new Set([object.id]) : new Set();
          this.setRoot(entry.body);
          this.inspectorRender();
        }
        selected = sceneSelection;
        projectionSelection = sceneProjectors;
        if (active && this.tools.tools.get(active.key)?.open) {
          this.setRoot(active.body);
        } else {
          this.setRoot(this.fallback);
          this.inspectorRender();
        }
        this.revision = revision;
        this.projectRef = project;
      } finally {
        selected = sceneSelection;
        projectionSelection = sceneProjectors;
        this.inRender = false;
      }
    }
  }

  scope.AlphaObjectEditors = ObjectEditors;
})(typeof window !== 'undefined' ? window : globalThis);
