"""Rebuild the UI suffix while retaining the Designer integration above it."""
from pathlib import Path
import html,json
ui=Path(__file__).resolve().parent
bundle=ui.parent/'show0310.js'
marker='// D3PB_UI_060_BEGIN'
source=bundle.read_text().split(marker)[0].rstrip()
guide='<article class="hyGuide">'
for line in (ui.parent.parent/'Guide.md').read_text().splitlines():
    if line.startswith('# ') or not line:continue
    tag='h3' if line.startswith('## ') else 'p'
    guide+='<'+tag+'>'+html.escape(line.lstrip('# '))+'</'+tag+'>'
js=(ui/'interface.js').read_text()
assert js.count('/* workspaces */') == 1, 'Missing or duplicate workspaces insertion point'
js=js.replace('/* workspaces */',(ui/'workspaces.js').read_text())
surface=(ui/'surface.js').read_text()
def literal(value):
    return json.dumps(value,ensure_ascii=False)
# Native menu labels are needed synchronously during integration initialization.
defs,rest=js.split(';(function(){',1)
built=source+'\n\n'+marker+'\n'+defs+"""
;(function installUI060(){
const style=document.createElement('style');
style.textContent="""+literal((ui/'design_system.css').read_text() + '\n' + (ui/'interface.css').read_text())+""";
document.head.append(style);
const HYBRID_GUIDE="""+literal(guide+'</article>')+';\n'+surface+'\n;(function(){'+rest+'\n})();\n'
assert len(built.encode())<=524288 and '</script' not in built.lower()
bundle.write_text(built)
