/* Keep inherited editor chrome on the shared graphite palette. Scene overlays,
   calibration geometry, timelines and feed assignments retain their data colors. */
(function () {
  'use strict';
  const style = document.createElement('style');
  style.id = 'alpha-graphite-components';
  style.textContent = `
    body.hybrid #projectName{background:var(--surface-deep);border-color:var(--line);color:var(--text)}
    body.hybrid footer{background:var(--surface-deep);border-color:var(--line);color:var(--text)}
    body.hybrid :is(.field,.note,.tag,.section .note,.inspector024 small,.projectCard300 span,.projectCard300 small,.mapping039-list-note){color:var(--muted)}
    body.hybrid :is(.section h3,.feedtop h2,.showpanel label,.mapprops label){color:var(--text);letter-spacing:normal}
    body.hybrid :is(.tag,.compactMore050>summary,.utility025 summary){border-color:var(--line);border-radius:var(--radius-control)}
    body.hybrid :is(.compactMore050>.utility-list025,.utility025 .utility-list025){background:var(--panel2);border:1px solid var(--line-strong);border-radius:var(--radius-window)}
    body.hybrid :is(.viewbar,.stage-actions,.view-group,.view-edit,.view-toggles,.command-group){background:var(--surface-deep);border-color:var(--line)}
    body.hybrid :is(.viewbar,.stage-actions) :is(button,select){background:var(--panel2);border-color:var(--line);color:var(--text)}
    body.hybrid :is(.viewbar,.stage-actions) button.active:not(.good,.warn,.bad){background:var(--surface-active);border-color:var(--accent);color:var(--text-bright)}
    body.hybrid :is(.viewbar,.stage-actions) button:hover:not(:disabled){background:var(--surface-hover);border-color:var(--line-strong)}
    body.hybrid :is(.field input,.field select,.mapcoords input,.mapbar select){background:var(--surface-deep);border:1px solid var(--line);border-radius:var(--radius-control);color:var(--text)}
    body.hybrid :is(.field input,.field select,.mapcoords input):focus{border-color:var(--accent)}
    body.hybrid :is(.inspector024,.hyMaterial,.section,.showpanel,.mapviews section,.maplist,.mapprops,.feedsettings,.feededit,.sourcecard,.outcard,.output){background:var(--panel);border-color:var(--line);border-radius:var(--radius-control)}
    body.hybrid :is(.sourcecard,.outcard).active{border-color:var(--selection)}
    body.hybrid .outcard.over{border-color:var(--good);box-shadow:0 0 0 1px var(--good)}
    body.hybrid :is(.mapscroll,.previewcanvas,.sourcecard svg,.outcard svg){background:var(--bg)}
    body.hybrid :is(.showitem,.maprow,.media-list){background:var(--panel2);border-color:var(--line);border-radius:var(--radius-control);color:var(--text)}
    body.hybrid :is(.showitem,.maprow,.media-list).active{background:var(--surface-active);border-color:var(--accent);color:var(--text-bright)}
    body.hybrid .mapping039-live{color:var(--text);font-family:var(--font-number)}
    body.hybrid .mapping039-dragover{outline-color:var(--good)!important}
    body.hybrid #alpha-timeline-dock:focus{outline:1px solid var(--accent);outline-offset:-1px}
    body.hybrid #feed :is(.sourcecard,.outcard) svg text{paint-order:stroke fill;stroke:var(--bg);stroke-width:.10em;stroke-linejoin:round}
    body.hybrid .tlgrid{background:var(--surface-deep);border-color:var(--line)}
    body.hybrid .tlrow{border-top-color:var(--line)}
    body.hybrid .tltrack{background:repeating-linear-gradient(90deg,transparent 0,transparent calc(20% - 1px),var(--line) calc(20% - 1px),var(--line) 20%),var(--surface-deep)}
    body.hybrid .transportrow input[data-tc]{font-family:var(--font-number);color:var(--text-bright)}
    body.hybrid .home300 :is(.projectCard300,.homeActions300){border-color:var(--line)}
    body.hybrid .home300 .projectCard300{min-height:64px;padding:8px!important;gap:4px}
    body.hybrid #modal .section{padding:8px;margin:6px 0}
    body.hybrid #modal.hyIce .d3pbClose050:hover{background:var(--surface-hover);color:var(--text);border-color:var(--accent)}
    body.hybrid #modal.hyIce .d3pbClose050:focus-visible{outline:1px solid var(--accent)}
    body.hybrid #modal #uvCanvas0514,body.hybrid #modal #uvModel0514{background:var(--surface-deep)!important}
    body.hybrid .engine026{background:var(--panel2);border-color:var(--line);color:var(--muted)}
    body.hybrid .engine026[data-active=gpu]{color:var(--good);border-color:var(--good)}
    body.hybrid .engine026[data-active=cpu]{color:var(--warn);border-color:var(--line-strong)}
    body.hybrid :is(button,.engine026).good{color:var(--good)}
    body.hybrid :is(button,.engine026).warn{color:var(--warn)}
    body.hybrid :is(button,.engine026).bad{color:var(--bad)}
  `;
  document.head.append(style);
})();
