/* Dock the existing Timeline/Transport renderer beneath Stage. Project and
   transport state remain owned by the verified legacy timeline commands. */
(function (scope) {
  'use strict';

  function dockHeight(requested, available) {
    const maximum = Math.max(100, available - 170);
    return Math.max(Math.min(130, maximum), Math.min(maximum, Math.round(requested)));
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { dockHeight };
    return;
  }

  const stage = document.querySelector('#stage');
  const show = document.querySelector('#show');
  if (!stage || !show) return;
  const storageKey = 'd3pb-alpha-timeline-dock-v1';
  function readSettings() {
    try { return JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; }
    catch { return {}; }
  }
  const saved = readSettings();
  let height = Number.isFinite(saved.height) ? saved.height : 260;
  let collapsed = saved.collapsed === true;
  let lastRevision = -1;
  let lastProject = null;
  let rendering = false;
  const dock = document.createElement('section');
  dock.id = 'alpha-timeline-dock';
  dock.setAttribute('aria-label','Таймлайн Stage');
  dock.tabIndex = -1;
  dock.addEventListener('pointerdown', event => {
    if (!event.target.closest('input,textarea,select,button,[contenteditable]')) dock.focus({ preventScroll: true });
  }, true);
  const grip = document.createElement('div');
  grip.className = 'alpha-timeline-grip';
  grip.setAttribute('role','separator');
  grip.setAttribute('aria-label','Изменить высоту таймлайна');
  grip.setAttribute('aria-orientation','horizontal');
  const bar = document.createElement('div');
  bar.className = 'alpha-timeline-bar';
  const slot = document.querySelector('body > header > .spacer');
  const header = slot.parentElement;
  const popup = document.createElement('div');
  popup.id = 'alpha-timeline-commands';
  popup.hidden = true;
  const overflow = document.createElement('div');
  overflow.className = 'alpha-timeline-overflow';
  const extra = document.createElement('div');
  popup.append(overflow, extra);
  function control(label, text, action) {
    const button = document.createElement('button');
    button.type = 'button';button.textContent=text;button.title=label;button.setAttribute('aria-label',label);
    button.addEventListener('click',action);return button;
  }
  const toggle = control('Свернуть или восстановить Timeline','⌄',()=>setCollapsed(!collapsed));
  const play = control('Воспроизведение / пауза','▶',togglePlayback);
  const stop = control('Остановить','■',()=>transportCommand('stop'));
  const timecode = document.createElement('output');timecode.className='alpha-timeline-timecode';timecode.textContent='00:00:00:00';
  timecode.setAttribute('aria-label','Текущий таймкод');
  const selectedTimeline = document.createElement('select');selectedTimeline.setAttribute('aria-label','Активный Timeline');
  let choosingTimeline = false;
  selectedTimeline.addEventListener('pointerdown',()=>{choosingTimeline=true;});
  selectedTimeline.addEventListener('focusin',()=>{choosingTimeline=true;});
  document.addEventListener('pointerdown',event=>{if(event.target!==selectedTimeline)choosingTimeline=false;},true);
  selectedTimeline.addEventListener('change',()=>{const id=selectedTimeline.value;choosingTimeline=false;activeTL=id;activeClip='';renderShow();store();});
  toggle.className='alpha-timeline-toggle';
  slot.append(bar);
  dock.append(grip,toggle,show);
  stage.append(dock);
  document.body.classList.add('alpha-timeline-stage');

  const originalRender = renderShow;
  const originalRenderAll = renderAll;
  const originalSwitch = switchTab;
  const originalRefresh = refreshShow;
  const originalRepaint = repaintPreview;
  function currentTransports() { return showData().transports.filter(t=>t.enabled && (!activeTL || t.timelineId===activeTL)); }
  function updateHeader() {
    const d=showData();
    if(!d.timelines.some(t=>t.id===activeTL)){activeTL=d.timelines[0]?.id||'';activeClip='';}
    const key=JSON.stringify(d.timelines.map(t=>[t.id,t.name]));
    if(selectedTimeline.dataset.key!==key){selectedTimeline.replaceChildren(...d.timelines.map(t=>new Option(t.name,t.id)));selectedTimeline.dataset.key=key;}
    if(!choosingTimeline) selectedTimeline.value=activeTL || d.timelines[0]?.id || '';
    const transports=currentTransports();
    const running=transports.find(t=>runFor(t).playing);
    const state=running||transports[0];
    timecode.textContent=state?tcFormat(runFor(state).time,d.fps):tcFormat(0,d.fps);
    play.textContent=running?'Ⅱ':'▶';play.disabled=!transports.length;stop.disabled=!transports.length;
  }
  function transportCommand(command) {
    const transports=currentTransports();
    if (!transports.length) { say('Создай транспорт для выбранного Timeline.','warn'); return; }
    transports.forEach(t=>transportAction(t,command));
    refreshShow();
  }
  function togglePlayback() {
    transportCommand(currentTransports().some(t=>runFor(t).playing)?'pause':'play');
  }
  function store() {
    try{localStorage.setItem(storageKey,JSON.stringify({height,collapsed}));scope.dispatchEvent(new Event('alpha-workspace-change'));}catch{}
  }
  function layout() {
    height=dockHeight(height,stage.clientHeight||innerHeight-100);
    dock.classList.toggle('alpha-timeline-collapsed',collapsed);
    dock.style.height=(collapsed?23:height)+'px';
    toggle.textContent=collapsed?'⌃':'⌄';
    show.classList.toggle('hidden',tab!=='stage');
    requestAnimationFrame(resize);
    store();
  }
  function setCollapsed(value) {
    collapsed=Boolean(value);layout();
    if(!collapsed && tab==='stage') renderShow();
    else updateHeader();
  }
  let layerDrag = null;
  function clearLayerDrag() {
    show.querySelectorAll('.alpha-timeline-drop').forEach(row => row.classList.remove('alpha-timeline-drop'));
    layerDrag = null;
  }
  function rowAt(event) {
    const row = show.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest('.tlrow');
    return row && show.contains(row) ? row : null;
  }
  show.addEventListener('pointerdown', event => {
    const label = event.target.closest('.tlrow > span');
    const id = label?.parentElement.querySelector('[data-clip]')?.dataset.clip;
    const timeline = showData().timelines.find(item => item.id === activeTL);
    if (event.button !== 0 || !id || !timeline) return;
    layerDrag = { pointer: event.pointerId, id, timeline, revision, x: event.clientX, y: event.clientY, moved: false };
    label.setPointerCapture(event.pointerId);
  }, true);
  show.addEventListener('pointermove', event => {
    if (layerDrag?.pointer !== event.pointerId) return;
    if (!layerDrag.moved && Math.hypot(event.clientX - layerDrag.x, event.clientY - layerDrag.y) < 5) return;
    layerDrag.moved = true; event.preventDefault();
    show.querySelectorAll('.alpha-timeline-drop').forEach(row => row.classList.remove('alpha-timeline-drop'));
    rowAt(event)?.classList.add('alpha-timeline-drop');
  }, true);
  show.addEventListener('pointerup', event => {
    const drag = layerDrag;
    if (!drag || drag.pointer !== event.pointerId) return;
    const target = rowAt(event)?.querySelector('[data-clip]')?.dataset.clip;
    clearLayerDrag();
    if (!drag.moved || drag.revision !== revision || drag.timeline.id !== activeTL || !showData().timelines.includes(drag.timeline)) return;
    const clips = drag.timeline.clips, from = clips.findIndex(item => item.id === drag.id), to = clips.findIndex(item => item.id === target);
    if (from < 0 || to < 0 || from === to) return;
    event.preventDefault(); event.stopImmediatePropagation();
    activeClip = drag.id;
    change(() => { const [clip] = clips.splice(from, 1); clips.splice(to, 0, clip); });
    renderShow();
  }, true);
  for (const type of ['pointercancel', 'lostpointercapture']) show.addEventListener(type, clearLayerDrag, true);
  const more = control('Команды Timeline', '⋯', () => {
    setOpen(popup.hidden);
  });
  more.setAttribute('aria-controls',popup.id);
  more.setAttribute('aria-expanded','false');
  const zoom = document.createElement('div');
  zoom.className = 'row';
  bar.append(more);

  function positionPopup() {
    if (popup.hidden) return;
    const rect = more.getBoundingClientRect();
    popup.style.top = rect.bottom + 5 + 'px';
    popup.style.left = Math.max(5,Math.min(innerWidth-popup.offsetWidth-5,rect.left))+'px';
  }
  function setOpen(open) {
    popup.hidden = !open;
    more.setAttribute('aria-expanded',String(open));
    positionPopup();
  }
  document.addEventListener('pointerdown',event=>{
    if(!popup.contains(event.target) && !bar.contains(event.target)) setOpen(false);
  },true);
  scope.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !popup.hidden){
      event.preventDefault();event.stopImmediatePropagation();setOpen(false);more.focus();
    }
  },true);

  // Measure the unmodified header first. Never allocate another line to Timeline.
  function fitHeader() {
    const visible = tab==='stage';
    bar.hidden = !visible;
    slot.classList.remove('alpha-transport-slot');
    slot.style.removeProperty('min-width');
    header.style.removeProperty('--timeline-title-width');
    header.classList.remove('alpha-tight-transport','alpha-fit-title');
    if(!visible){setOpen(false);return;}
    const baseline = header.offsetHeight;
    slot.classList.add('alpha-transport-slot');
    const titleWidth = document.getElementById('projectName').offsetWidth;
    const available = slot.clientWidth;
    slot.style.minWidth = '174px';
    // On single-line headers the flexible project title can give up unused
    // space before we move playback controls into the menu.
    if(header.offsetHeight>baseline && baseline<=55){
      const limit = Math.max(100, titleWidth + available - 176);
      header.classList.add('alpha-fit-title');
      header.style.setProperty('--timeline-title-width',limit+'px');
    }
    for(const width of [82,30]){
      if(header.offsetHeight<=baseline) break;
      slot.style.minWidth = width+'px';
    }
    if(header.offsetHeight>baseline) header.classList.add('alpha-tight-transport');
    const space = slot.clientWidth;
    // Keep the original controls and event handlers in both presentations.
    const groups = [[selectedTimeline,250],[play,82],[stop,82],[timecode,174],[zoom,620]];
    for(const [node,minimum] of groups){
      if(space>=minimum) bar.insertBefore(node,more);
      else overflow.append(node);
    }
    positionPopup();
  }
  const headerObserver = new ResizeObserver(fitHeader);
  for(const node of header.children) if(node!==slot) headerObserver.observe(node);
  headerObserver.observe(header);
  function organizeTimeline() {
    const grid = show.querySelector('.tlgrid');
    if (!grid) return;
    const panel = grid.closest('.showpanel');
    panel.classList.add('alpha-track-panel');
    const controls = panel.querySelectorAll(':scope > .row')[1];
    zoom.replaceChildren();
    if (controls) zoom.append(...controls.children);
    const add = show.querySelector('#clipAdd');
    if (add) zoom.prepend(add);
    // Keep all secondary Show controls within #show for delegated listeners.
    extra.replaceChildren();
    for(const section of [...show.children]){
      if(section!==panel) extra.append(section);
      else for(const child of [...panel.children]){
        if(!child.contains(grid) && child!==controls) extra.append(child);
      }
    }
    show.append(popup);
    fitHeader();
    for (const clip of grid.querySelectorAll('[data-clip]')) {
      const handle = document.createElement('span');
      handle.className = 'alpha-duration';
      handle.title = 'Изменить длительность';
      clip.append(handle);
      handle.onpointerdown = event => {
        if (event.button !== 0) return;
        event.preventDefault(); event.stopPropagation();
        const data = showData(), tl = data.timelines.find(t => t.id === activeTL);
        const item = tl?.clips.find(c => c.id === clip.dataset.clip);
        if (!item) return;
        const initial = revision, length = timelineLength(tl), width = clip.parentElement.clientWidth;
        const duration = e => clamp(Math.round((item.duration + (e.clientX-event.clientX)*length/width)*data.fps)/data.fps, 1/data.fps, 86400-item.start);
        handle.setPointerCapture(event.pointerId);
        handle.onpointermove = e => { clip.style.width = duration(e)/length*100+'%'; };
        handle.onpointercancel = () => renderShow();
        handle.onpointerup = e => {
          handle.onpointermove = handle.onpointerup = null;
          if (initial !== revision) return renderShow();
          const next = duration(e);
          if (next !== item.duration) change(() => { item.duration = next; activeClip = item.id; });
          renderShow();
        };
      };
    }
  }
  renderShow=function(){
    if(rendering)return;
    const previous=tab;
    if(tab!=='stage'){updateHeader();return;}
    zoom.replaceChildren();
    rendering=true;
    // Existing Show Control, PNG-drop and layer reorder wrappers use the show
    // context during rendering. Restore Stage before any user command executes.
    if(tab==='stage')tab='show';
    try{originalRender.apply(this,arguments);}
    finally{tab=previous;rendering=false;}
    for (const label of show.querySelectorAll('.tlrow > span[draggable]')) label.draggable = false;
    organizeTimeline();
    lastRevision=revision;lastProject=project;
    updateHeader();
  };
  renderAll=function(){
    const result=originalRenderAll.apply(this,arguments);
    if(tab==='stage'){
      if(lastRevision!==revision||lastProject!==project||!show.childElementCount)renderShow();
      else updateHeader();
    }
    return result;
  };
  switchTab=function(next){
    if(next==='show'){
      collapsed=false;
      const result=originalSwitch('stage');
      layout();renderShow();return result;
    }
    const result=originalSwitch.apply(this,arguments);
    if(next==='stage'){layout();renderShow();}
    fitHeader();
    return result;
  };
  refreshShow=function(){const result=originalRefresh.apply(this,arguments);updateHeader();return result;};
  repaintPreview=function(){const result=originalRepaint.apply(this,arguments);if(tab==='stage')refreshShow();return result;};
  let drag=null;
  grip.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;event.preventDefault();
    if(collapsed)setCollapsed(false);
    drag={id:event.pointerId,y:event.clientY,height};grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    height=dockHeight(drag.height+drag.y-event.clientY,stage.clientHeight);dock.style.height=height+'px';requestAnimationFrame(resize);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(type,event=>{if(drag?.id!==event.pointerId)return;drag=null;store();});
  scope.addEventListener('resize',()=>{if(tab==='stage')layout();});
  scope.addEventListener('keydown',event=>{
    if(tab!=='stage'||event.code!=='Space'||event.metaKey||event.ctrlKey||event.altKey||event.repeat||
      event.target?.closest?.('input,textarea,select,button,[contenteditable],dialog[open]'))return;
    event.preventDefault();event.stopImmediatePropagation();togglePlayback();
  },true);
  scope.alphaTimeline = {
    capture: () => ({ height, collapsed, activeTL }),
    restore(state) {
      if (!state || !Number.isFinite(state.height)) return;
      height = state.height;
      if (showData().timelines.some(timeline => timeline.id === state.activeTL)) { activeTL = state.activeTL; activeClip = ''; }
      setCollapsed(state.collapsed === true);
    },
  };
  const style=document.createElement('style');style.textContent=`
    #alpha-timeline-dock .alpha-timeline-drop{outline:1px solid var(--accent);outline-offset:-1px}
    #alpha-timeline-dock {flex:none;position:relative;min-height:23px;display:flex;flex-direction:column;background:var(--panel);border-top:1px solid var(--line);overflow:hidden}
    .alpha-timeline-grip {height:5px;flex-shrink:0;cursor:ns-resize;background:var(--line)}
    .alpha-timeline-grip:hover {background:var(--accent)}
    body.hybrid > header.alpha-tight-transport{column-gap:2px;padding-inline:2px}
    body.hybrid header.alpha-fit-title .alpha-transport-slot + #projectName{max-width:var(--timeline-title-width)}
    .alpha-transport-slot{position:relative;height:0}
    .alpha-timeline-bar:not([hidden]){display:flex;position:absolute;inset:0;align-items:center;gap:2px;white-space:nowrap}
    body.hybrid .alpha-timeline-bar button{min-width:24px;padding:1px 4px;height:24px}
    .alpha-timeline-bar select{width:clamp(72px,100% - 176px,125px);min-width:0;height:24px;padding-block:0}
    .alpha-timeline-bar .row{flex-wrap:nowrap;gap:3px;margin:0}
    .alpha-timeline-timecode{font:13px var(--font-number);font-variant-numeric:tabular-nums;color:var(--text);white-space:nowrap;padding-inline:3px}
    #alpha-timeline-commands:not([hidden]){display:block;position:fixed;z-index:1100;width:min(680px,95vw);max-height:calc(100vh - 85px);overflow:auto;background:var(--panel);padding:6px;border:1px solid var(--line);box-shadow:0 6px 16px #0007}
    .alpha-timeline-overflow{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
    .alpha-timeline-overflow select{max-width:180px}
    .alpha-timeline-overflow .row{margin:0}
    body.hybrid #alpha-timeline-dock .alpha-timeline-toggle{position:absolute;z-index:5;top:5px;left:8px;min-width:26px;height:18px;padding:0 4px;line-height:14px}
    #alpha-timeline-dock.alpha-timeline-collapsed .alpha-track-panel{display:none!important}
    #alpha-timeline-dock .tlrow > span{position:sticky;left:0;z-index:3;background:var(--panel);border-right:1px solid var(--line);align-self:stretch;display:flex;align-items:center;cursor:grab}
    #alpha-timeline-dock .tlruler{position:sticky;top:0;background:var(--panel);z-index:4}
    #alpha-timeline-dock .alpha-duration{position:absolute;right:0;top:0;height:100%;width:7px;border-right:2px solid #ddd;cursor:ew-resize;touch-action:none}
    #alpha-timeline-dock #show {flex:1;min-height:0;overflow:auto;padding:5px;background:var(--bg)}
    #alpha-timeline-dock #show .feedtop {padding:2px 4px;min-height:26px;margin:0}
    #alpha-timeline-dock #show .feedtop h2,#alpha-timeline-dock #showStage,#alpha-timeline-dock #tlPick {display:none}
    #alpha-timeline-dock #show .showpanel {margin-top:5px!important;padding:4px;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--panel)}
    #alpha-timeline-dock #show .tlrow {min-height:27px}
    #alpha-timeline-dock #show .tltrack {height:26px}
    #alpha-timeline-dock #show .tlclip {border-radius:2px}
    #alpha-timeline-dock #show .alpha-track-panel{margin-top:0!important;padding-top:0}
    body.clean-preview #alpha-timeline-dock {display:none!important}
  `;document.head.append(style);
  layout();fitHeader();if(tab==='stage')renderShow();else updateHeader();
})(typeof window !== 'undefined' ? window : globalThis);
