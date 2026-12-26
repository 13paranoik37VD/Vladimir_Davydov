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
  const title = document.createElement('strong');
  title.textContent = 'Timeline';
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
  const spacer = document.createElement('span');spacer.className='spacer';
  bar.append(toggle,title,selectedTimeline,spacer,play,stop,timecode);
  dock.append(grip,bar,show);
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
    dock.style.height=(collapsed?31:height)+'px';
    toggle.textContent=collapsed?'⌃':'⌄';
    show.classList.toggle('hidden',collapsed || tab!=='stage');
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
    dock.classList.toggle('alpha-timeline-expanded');
    more.setAttribute('aria-expanded', String(dock.classList.contains('alpha-timeline-expanded')));
  });
  const zoom = document.createElement('div');
  zoom.className = 'row';
  bar.insertBefore(zoom, spacer);
  bar.append(more);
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
    if(tab==='stage'&&collapsed){updateHeader();return;}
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
      if(!collapsed&&(lastRevision!==revision||lastProject!==project||!show.childElementCount))renderShow();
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
    if(next==='stage'){layout();if(!collapsed)renderShow();}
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
    #alpha-timeline-dock {flex:none;min-height:31px;display:flex;flex-direction:column;background:var(--panel);border-top:1px solid var(--line);overflow:hidden}
    .alpha-timeline-grip {height:5px;flex-shrink:0;cursor:ns-resize;background:var(--line)}
    .alpha-timeline-grip:hover {background:var(--accent)}
    .alpha-timeline-bar {display:flex;align-items:center;gap:6px;min-height:26px;padding:2px 6px;background:var(--panel2);border-bottom:1px solid var(--line);flex-shrink:0}
    .alpha-timeline-bar button {min-width:28px;padding:2px 5px}
    #alpha-timeline-dock:not(.alpha-timeline-expanded) #show > :not(.alpha-track-panel),
    #alpha-timeline-dock:not(.alpha-timeline-expanded) .alpha-track-panel > :not(.tlZoom064,.tlgrid){display:none!important}
    #alpha-timeline-dock .tlrow > span{position:sticky;left:0;z-index:3;background:var(--panel);border-right:1px solid var(--line);align-self:stretch;display:flex;align-items:center;cursor:grab}
    #alpha-timeline-dock .tlruler{position:sticky;top:0;background:var(--panel);z-index:4}
    #alpha-timeline-dock .alpha-duration{position:absolute;right:0;top:0;height:100%;width:7px;border-right:2px solid #ddd;cursor:ew-resize;touch-action:none}
    #alpha-timeline-dock .alpha-timeline-bar{overflow-x:auto;white-space:nowrap}
    .alpha-timeline-bar > .row{flex-wrap:nowrap}
    .alpha-timeline-bar select {max-width:180px}
    .alpha-timeline-timecode {font:13px var(--font-number);min-width:100px;text-align:right;font-variant-numeric:tabular-nums;color:var(--text);padding:0 6px}
    #alpha-timeline-dock #show {flex:1;min-height:0;overflow:auto;padding:5px;background:var(--bg)}
    #alpha-timeline-dock #show .feedtop {padding:2px 4px;min-height:26px;margin:0}
    #alpha-timeline-dock #show .feedtop h2,#alpha-timeline-dock #showStage,#alpha-timeline-dock #tlPick {display:none}
    #alpha-timeline-dock #show .showpanel {margin-top:5px!important;padding:4px;border:1px solid var(--line);border-radius:var(--radius-control);background:var(--panel)}
    #alpha-timeline-dock #show .tlrow {min-height:27px}
    #alpha-timeline-dock #show .tltrack {height:26px}
    #alpha-timeline-dock #show .tlclip {border-radius:2px}
    #alpha-timeline-dock.alpha-timeline-collapsed #show {display:none!important}
    body.clean-preview #alpha-timeline-dock {display:none!important}
  `;document.head.append(style);
  layout();if(tab==='stage'&&!collapsed)renderShow();else updateHeader();
})(typeof window !== 'undefined' ? window : globalThis);
