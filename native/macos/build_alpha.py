"""Build an isolated D3 Project Builder 1.0.1 from a signed 0.9.0 bundle."""
import argparse
import hashlib
from pathlib import Path
import plistlib
import re
import subprocess
import tempfile

VERSION = '1.0.1'
TITLE = 'D3 Project Builder 1.0.1'
IDENTIFIER = 'local.d3pb.projectbuilder.preview101'
PORT = '8769'
REPO = Path(__file__).resolve().parents[2]


def check(*args):
    subprocess.run(args, check=True)


def build(base, output):
    if output.name != TITLE + '.app' or output.exists() or output == base:
        raise ValueError(f'Provide a new destination named {TITLE}.app')
    check('/usr/bin/codesign', '--verify', '--deep', '--strict', base)
    original = plistlib.loads((base / 'Contents/Info.plist').read_bytes())
    base_version = original['CFBundleShortVersionString']
    if base_version != '0.9.0' or original['CFBundleIdentifier'] != 'local.d3pb.projectbuilder.preview090':
        raise ValueError('The seed must be the signed 0.9.0 application')
    with tempfile.TemporaryDirectory(prefix='d3pb-preview-', dir=output.parent) as temp:
        stage = Path(temp)
        app = stage / output.name
        check('/usr/bin/ditto', base, app)
        contents = app / 'Contents'
        res = contents / 'Resources'
        plist = {**original, 'CFBundleName': TITLE, 'CFBundleDisplayName': TITLE,
                 'CFBundleIdentifier': IDENTIFIER, 'CFBundleVersion': VERSION, 'CFBundleShortVersionString': VERSION}
        (contents / 'Info.plist').write_bytes(plistlib.dumps(plist))
        bundle = (REPO / 'updates/show0310.js').read_bytes()
        python = (REPO / 'updates/show0310.py').read_bytes()
        if len(bundle) > 600000 or len(python) > 524288 or b'</script' in bundle.lower():
            raise ValueError('Candidate exceeds integration limits')
        if b"SHOW_VERSION='1.0.1'" not in python:
            raise ValueError('Candidate bridge version mismatch')
        compile(python, 'd3pb_show0310.py', 'exec')
        (res / 'd3pb_show0310.py').write_bytes(python)
        seed = res / 'D3_Project_Builder.html'
        data = seed.read_bytes()
        begin, end = b'// D3PB_SHOW_0310_BEGIN\n', b'// D3PB_SHOW_0310_END\n'
        if data.count(begin) != 1 or data.count(end) != 1:
            raise ValueError('Invalid integration markers on seed')
        prefix, suffix = data.split(begin, 1)
        _, suffix = suffix.split(end, 1)
        data = prefix + begin + bundle.rstrip() + b'\n' + end + suffix
        data = data.replace(b"const VERSION='0.9.0'", b"const VERSION='1.0.1'", 1)
        if b"const VERSION='1.0.1'" not in data:
            raise ValueError('Cannot identify editor version')
        # Extend the signed seed editor in memory. Keep the radius in local metres.
        surface_fields = [
            ("type==='surface'?{width:60,height:30,", "type==='surface'?{width:60,height:30,cornerRadius:0,"),
            ("fnum('Ширина · м','width',o,.001,10000,.1)+fnum('Высота · м','height',o,.001,10000,.1)",
             "fnum('Ширина · м','width',o,.001,10000,o.type==='surface'?'any':.1)+fnum('Высота · м','height',o,.001,10000,o.type==='surface'?'any':.1)"),
            ("fnum('Полотно W · px','pxW',o,1,1000000,1,true)",
             "fnum('Радиус углов · м','cornerRadius',o,0,Math.min(o.width,o.height)/2,'any')+fnum('Полотно W · px','pxW',o,1,1000000,1,true)"),
            ("target[parts[0]]=v});", "target[parts[0]]=v;if(o.type==='surface'&&['width','height','cornerRadius'].includes(k))o.cornerRadius=surfaceRadius101(o)});"),
            ("if(o.type==='ring'||o.type==='curve')o.cols=Math.max(o.cols,",
             "if(o.type==='surface')o.cornerRadius=surfaceRadius101(o,x.cornerRadius);if(o.type==='ring'||o.type==='curve')o.cols=Math.max(o.cols,"),
            ("function mesh(o,contour=true){",
             "function surfaceRadius101(o,r=o.cornerRadius){return Number.isFinite(r)?clamp(r,0,Math.min(o.width,o.height)/2):0}\nfunction mesh(o,contour=true){"),
        ]
        for before, after in surface_fields:
            if data.count(before.encode()) != 1:
                raise ValueError('Cannot identify surface field ' + before)
            data = data.replace(before.encode(), after.encode(), 1)
        legacy_calculator = b'(function calculator0218(){'
        if data.count(legacy_calculator) != 1:
            raise ValueError('Cannot identify legacy calculator')
        data = data.replace(legacy_calculator, legacy_calculator + b' return;', 1)
        # Route only Mapping mutations through the Alpha draft. Exact-match
        # checks reject an incompatible seed rather than silently editing live data.
        mapping_hooks = {
            b"change(()=>o.calibration={enabled:$('#calEnable').checked,corners,edges:Array.from({length:4},(_,i)=>clamp(num($('#cale'+i).value)/100,0,.5)),gamma:clamp(num($('#calGamma').value,1),.1,4)})":
                b"const patch=$('#calibration').dataset.mode==='manual'?{edges:Array.from({length:4},(_,i)=>clamp(num($('#cale'+i).value)/100,0,.5)),gamma:clamp(num($('#calGamma').value,1),.1,4)}:{corners};change(()=>o.calibration={...calFor(o),enabled:$('#calEnable').checked,...patch})",
            b"project.objects.filter(o=>mediaTarget(o)&&resolution(o).every(v=>v>0)&&(o.type!=='projector'||o.id===selected))":
                b"window.alphaMappingDraft.candidates()",
            b"if(e.key==='Escape'&&mapDrag){mapDrag=null;mapPaint();say":
                b"if(e.key==='Escape'&&mapDrag){e.preventDefault();mapDrag=null;mapPaint();say",
            b"e.key.toLowerCase()==='d'&&!e.repeat&&!$('#modal').open":
                b"e.key.toLowerCase()==='d'&&!e.repeat&&!window.alphaMappingDraft?.focused()&&tab==='stage'&&(!window.alphaKeyboard||window.alphaKeyboard.objectAction(e))&&!$('#modal').open",
            b"$('#mapTarget').onchange=e=>{selected=e.target.value;mapRegionIndex=0;mapAssetId='';renderMapping()}":
                b"$('#mapTarget').onchange=e=>{window.alphaMappingDraft.select(e.target.value);mapRegionIndex=0;mapAssetId='';renderMapping()}",
            b"if(tab==='mapping'){let o=mapObject(),a=mapAssetFor(o),list=clone(mapRegions(o))":
                b"if(tab==='mapping'||window.alphaMappingDraft?.focused()){let o=mapObject(),a=mapAssetFor(o),list=clone(mapRegions(o))",
            b"if(tab!=='mapping'||drag)return;for(let c of $$('#mapping .mapscroll canvas'))":
                b"if(!window.alphaMappingDraft?.isOpen()||drag)return;for(let c of $$('#mapping .mapscroll canvas'))",
            b"$('#mediaLibrary').onclick=mediaLibrary": b"$('#mediaLibrary').onclick=()=>mediaLibrary()",
            b"async function openHome300(startup=false){":
                b"async function openHome300(startup=false){if(!startup&&window.alphaMappingDraft?.hasChanges())return window.alphaMappingDraft.leave(()=>openHome300(startup));",
            b"const mediaAsset=id=>mediaAssets().find(a=>a.id===id);":
                b"const mediaAsset=id=>mediaAssets().find(a=>a.id===id)||window.alphaMappingDraft?.asset(id);",
            b"mediaAssets()[0]}\nfunction mapCommit":
                b"(window.alphaMappingDraft?.assets()||mediaAssets())[0]}\nfunction mapCommit",
            b'${mediaAssets().map(x=>`<option value="${safe(x.id)}"':
                b'${(window.alphaMappingDraft?.assets()||mediaAssets()).map(x=>`<option value="${safe(x.id)}"',
            "say('Content Mapping обновлён.','good')".encode(): "say('Черновик Mapping обновлён.','good')".encode(),
            b"change(()=>{o.contentMap=list.map(mapClean)})":
                b"window.alphaMappingDraft.regions(o,list.map(mapClean))",
            b"change(()=>o.contentMap=next)": b"window.alphaMappingDraft.regions(o,next)",
            b"change(()=>delete o.contentMap)": b"window.alphaMappingDraft.regions(o,undefined)",
            b"mapAssetId='';pickMedia(o?.id||null)": b"mapAssetId='';window.alphaMappingDraft.pick(o)",
            "button(left,'+ Импорт PNG',()=>pickMedia());".encode():
                "button(left,'+ Импорт PNG',()=>window.alphaMappingDraft.pick(mapObject()));".encode(),
            b"assets=mediaAssets().filter(a=>a.kind==='image')":
                b"assets=window.alphaMappingDraft.assets().filter(a=>a.kind==='image')",
            b"change(()=>{for(let [o,list] of groups)o.contentMap=list})":
                b"window.alphaMappingDraft.route(groups)",
            b"!owner.objects.includes(o))return;":
                b"!window.alphaMappingDraft.contains(o))return;",
            b"const same=mediaAssets().find(x=>x.kind==='image'&&x.w===a.w&&x.h===a.h&&x.data===a.data);":
                b"const same=window.alphaMappingDraft.assets().find(x=>x.kind==='image'&&x.w===a.w&&x.h===a.h&&x.data===a.data);",
            b"change(()=>{if(!same)project.media=[...mediaAssets(),a];o.opacityMask022={id:a.id,mode:'white'}});":
                b"window.alphaMappingDraft.mask(o,a,!!same);",
            b"change(()=>delete o.opacityMask022);mediaChanged()":
                b"window.alphaMappingDraft.removeMask(o);mediaChanged()",
            b"project===owner&&owner.objects.includes(o)&&dialog.open&&cv.isConnected":
                b"project===owner&&(owner.objects.includes(o)||window.alphaMappingDraft.contains(o))&&dialog.open&&cv.isConnected",
            b"change(()=>{project.media=[...mediaAssets(),a];o.opacityMask022={id:a.id,mode:'white'}});mediaElement(a);":
                b"if(window.alphaMappingDraft.contains(o))window.alphaMappingDraft.mask(o,a,false);else change(()=>{project.media=[...mediaAssets(),a];o.opacityMask022={id:a.id,mode:'white'}});mediaElement(a);",
            b"change(()=>{project.media=[...mediaAssets(),...list];o.mediaId=a.id;o.mediaFit='stretch';delete o.contentMap;if(mask)o.opacityMask022={id:mask.id,mode:'white'}});":
                b"if(window.alphaMappingDraft.contains(o))window.alphaMappingDraft.atlas(o,a,mask,list);else change(()=>{project.media=[...mediaAssets(),...list];o.mediaId=a.id;o.mediaFit='stretch';delete o.contentMap;if(mask)o.opacityMask022={id:mask.id,mode:'white'}});",
            "Выбери PNG…</option>'+mediaAssets().filter(a=>a.kind==='image')".encode():
                "Выбери PNG…</option>'+(window.alphaMappingDraft.contains(o)?window.alphaMappingDraft.assets():mediaAssets()).filter(a=>a.kind==='image')".encode(),
            b"$('#openUV0514').onclick=()=>uvStudio0514(o)":
                b"$('#openUV0514').onclick=()=>window.alphaMappingDraft.editFor(o.id,uvStudio0514)",
            b"b.onclick=()=>{mapAssetId='';mapRegionIndex=0;switchTab('mapping')};$('#objectFit')":
                b"b.onclick=()=>window.alphaMappingDraft.openFor(o.id);$('#objectFit')",
            b"$('#png022map').onclick=()=>{mapAssetId='';mapRegionIndex=0;switchTab('mapping')}":
                b"$('#png022map').onclick=()=>window.alphaMappingDraft.openFor(o.id)",
            b"$('#png022test').onclick=()=>pickMedia(o.id)":
                b"$('#png022test').onclick=()=>window.alphaMappingDraft.importFor(o.id)",
            b"$('#objectFit').onchange=e=>mediaAssign(o,o.mediaId,e.target.value)":
                b"$('#objectFit').onchange=e=>window.alphaMappingDraft.fitFor(o.id,e.target.value)",
            b"change(()=>{project.media=[...mediaAssets(),a];o.mediaId=a.id;o.mediaFit='stretch';if(o.type==='model'&&(!o.pxW||!o.pxH)){o.pxW=W;o.pxH=H}})":
                b"window.alphaMappingDraft.assignAssetFor(o,a,W,H)",
            b"$('#mediaImportObject').onclick=()=>pickMedia(o.id)":
                b"$('#mediaImportObject').onclick=()=>window.alphaMappingDraft.importFor(o.id)",
            b"add.onclick=()=>{if(Array.isArray(o.contentMap)){switchTab('mapping');$('#mapImport')?.click()}else pickMedia(o.id)}":
                b"add.onclick=()=>window.alphaMappingDraft.importFor(o.id)",
            b"$('#png022mask').onclick=()=>{maskTarget=o.id;maskInp.click()}":
                b"$('#png022mask').onclick=()=>window.alphaMappingDraft.editFor(o.id,draft=>{maskTarget=draft;maskInp.click()})",
            b"o=project.objects.find(o=>o.id===maskTarget),p=project;maskInp.value=''":
                b"o=maskTarget,p=project;maskInp.value=''",
            b"let a=await readMedia(f);if(project!==p)return;if([...mediaAssets(),a].reduce":
                b"let a=await readMedia(f);if(project!==p||!window.alphaMappingDraft.contains(o))return;if([...mediaAssets(),a].reduce",
            b"change(()=>{project.media=[...mediaAssets(),a];o.opacityMask022={id:a.id,mode:$('#mask022mode').value}})":
                b"window.alphaMappingDraft.mask(o,a,false,$('#mask022mode').value)",
            b"$('#png022remove').onclick=()=>change(()=>delete o.opacityMask022)":
                b"$('#png022remove').onclick=()=>window.alphaMappingDraft.editFor(o.id,draft=>window.alphaMappingDraft.removeMask(draft))",
            b"dialog.close();projectorVolumeDialog0515(o,null,i)":
                b"dialog.close();window.alphaMappingDraft.outside(o,live=>projectorVolumeDialog0515(live,null,i))",
            b"dialog.close();uvCopy0514(o,q.mode==='cross'?'atlas':'cross')":
                b"dialog.close();window.alphaMappingDraft.outside(o,live=>uvCopy0514(live,q.mode==='cross'?'atlas':'cross'))",
        }
        for needle, replacement in mapping_hooks.items():
            if data.count(needle) != 1:
                raise ValueError('Cannot identify Mapping hook: ' + needle.decode())
            data = data.replace(needle, replacement, 1)
        # Give each nested editor local DOM selectors and its own lifecycle.
        for signature, kind, mapping in [
            ("$('#tlEdit').onclick=()=>{if(!tl)return;", 'timeline', False),
            ('function editClip(tl,c){', 'clip', False),
            ('function editLayerRegion(o,l){', 'layer', False),
            ('function uvStudio0514(o){', 'uv', True),
            ('function meshDialog0216(){', 'mesh', True),
            ('function openRouter(){', 'router', True),
        ]:
            start = signature.encode()
            if data.count(start) != 1:
                raise ValueError('Missing nested editor: ' + signature)
            local = "const {modal,$,$$}=window.alphaForm('%s',%s);" % (kind, str(mapping).lower())
            data = data.replace(start, start + local.encode(), 1)
        designer_hooks = {
            b"function openTechnicalSnapshot070(){":
                b"workspaceUI080.openTechnicalImport=openTechnicalSnapshot070;\n function openTechnicalSnapshot070(){",
            b"if(connection.textContent!==labels[state])connection.textContent=labels[state];":
                "if(window.alphaDesignerStatus){window.alphaDesignerStatus.connection(state,(ep?key(ep):'Адрес не задан')+(same?' · '+new Date(last.at).toLocaleTimeString():''));return;}if(connection.textContent!==labels[state])connection.textContent=labels[state];".encode(),
        }
        for needle, replacement in designer_hooks.items():
            if data.count(needle) != 1:
                raise ValueError('Cannot identify Designer hook: ' + needle.decode())
            data = data.replace(needle, replacement, 1)
        window_hooks = {
            b"let q=clone(d.orig),hit=document.elementFromPoint(e.clientX,e.clientY),cross=side===":
                b"let q=clone(d.orig),hit=e.target.ownerDocument.elementFromPoint(e.clientX,e.clientY),cross=side===",
            b"dst=$('#mapCanvas_dst'),hit=document.elementFromPoint(e.clientX,e.clientY);":
                b"dst=$('#mapCanvas_dst'),hit=e.target.ownerDocument.elementFromPoint(e.clientX,e.clientY);",
            b"const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));":
                b"const $=s=>window.alphaDetached?.query(s)||document.querySelector(s), $$=s=>window.alphaDetached?.queryAll(s)||Array.from(document.querySelectorAll(s));",
        }
        nudge = b"else if(tab==='stage'){let o=obj();if(o){let b=cameraBasis()"
        if data.count(nudge) != 1:
            raise ValueError('Cannot identify Stage nudge lock hook')
        data = data.replace(nudge, b"else if(tab==='stage'&&(!window.alphaKeyboard||window.alphaKeyboard.objectAction(e))){let o=obj();if(o&&(!window.alphaObjectSelection||window.alphaObjectSelection.canMove(o))){let b=cameraBasis()", 1)
        timeline_nudge = b"else if(tab==='show'&&dx)"
        if data.count(timeline_nudge) != 1:
            raise ValueError('Cannot identify Timeline nudge command')
        data = data.replace(timeline_nudge, b"else if((tab==='show'||tab==='stage'&&window.alphaKeyboard?.timelineFocused(e))&&dx)", 1)
        group_members = b"o.type==='projector'?groupPJ(o):moveGroups&&o.group?groupMembers(o):[o]"
        if data.count(group_members) != 2:
            raise ValueError('Cannot identify Stage move selection hooks')
        data = data.replace(group_members, b"(window.alphaObjectSelection?.members(o)||(o.type==='projector'?groupPJ(o):moveGroups&&o.group?groupMembers(o):[o]))")
        for needle, replacement in window_hooks.items():
            if data.count(needle) != 1:
                raise ValueError('Cannot identify native tool hook: ' + needle.decode())
            data = data.replace(needle, replacement, 1)
        specialist_hooks = {
            b"if(!targets.length||!projectors.length){say('" + 'Добавь поверхность или OBJ и хотя бы один проектор.'.encode() + b"','warn');return}":
                b"if(!targets.length||!projectors.length){say('" + 'Добавь поверхность или OBJ и хотя бы один проектор.'.encode() + b"','warn');return}\n const specialist=window.alphaSpecialist.create('specialist:universal','Universal QuickCal',owner);if(!specialist)return;\n const $=specialist.query,modal=specialist.modal,change=specialist.change;",
            b"let liveCursor=null,cursorRequest=null,nextPixel=null,cursorHeartbeat=null;":
                b"let liveCursor=null,cursorRequest=null,nextPixel=null,cursorHeartbeat=null;\n let savedDraftSignature=JSON.stringify(draft);\n specialist.configure({dirty:()=>JSON.stringify(draft)!==savedDraftSignature,save:()=>save(),blocking:()=>busy||!!liveCursor});",
            b"function save(){change(()=>owner.universalCal090=structuredClone(draft))}":
                b"function save(){change(()=>owner.universalCal090=structuredClone(draft));savedDraftSignature=JSON.stringify(draft);generated.clear()}",
            b"function checkSession(){\n  if(!$('#modal').open||owner!==project||!status.isConnected)":
                b"function checkSession(){\n  specialist.assertValid();\n  if(!$('#modal').open||owner!==project||!status.isConnected)",
            b"if(busy)return;busy=true;const controls=[...box.querySelectorAll('input,button,select')];":
                b"if(busy||!specialist.begin())return;busy=true;const controls=[...box.querySelectorAll('input,button,select')];",
            b"finally{busy=false;for(const el of controls)el.disabled=false;$('#modalOK').disabled=false;if(status.isConnected)":
                b"finally{busy=false;specialist.end();for(const el of controls)el.disabled=false;$('#modalOK').disabled=false;if(status.isConnected)",
        }
        for needle, replacement in specialist_hooks.items():
            if data.count(needle) != 1:
                raise ValueError('Cannot identify specialist calibration hook: ' + needle.decode())
            data = data.replace(needle, replacement, 1)
        # The Ice wizard shares the specialist shell, including its nested local
        # forms. Scope the legacy profile fields without changing their math.
        profile_begin = data.index(b'function setProfileFields(p){')
        profile_end = data.index(b'function rememberProfile(d){', profile_begin)
        profile = data[profile_begin:profile_end]
        for old, new in {
            b'function setProfileFields(p){': b'function setProfileFields(p,query=$){',
            b'function bindProfileFields(o){': b'function bindProfileFields(o,query=$){',
            b'function getProfileFields(){': b'function getProfileFields(query=$){',
            b'setProfileFields(p);': b'setProfileFields(p,query);',
            b'throw:(l[1]+l[2])/2});': b'throw:(l[1]+l[2])/2},query);',
            b'throw:o.throw});}': b'throw:o.throw},query);}',
        }.items():
            if profile.count(old) != 1:
                raise ValueError('Cannot identify scoped projector profile hook: ' + old.decode())
            profile = profile.replace(old, new, 1)
        profile = profile.replace(b"$('#", b"query('#")
        data = data[:profile_begin] + profile + data[profile_end:]
        ice_begin = data.index(b' function openIce0528(){')
        ice_end = data.index(b' function installIce0528(){', ice_begin)
        ice = data[ice_begin:ice_end]
        ice_hooks = {
            'const owner=project,existing=project.ice0528;':
                "const owner=project,existing=project.ice0528;\n  const specialist=window.alphaSpecialist.create('specialist:ice','Ледовая калибровка',owner);if(!specialist)return;\n  const $=specialist.query,$$=specialist.queryAll,modal=specialist.modal,change=specialist.change;",
            "let mapAngle=0,mapFilter='',mirrorX=false,mirrorY=false;":
                "let mapAngle=0,mapFilter='',mirrorX=false,mirrorY=false;\n  const localSignature=()=>JSON.stringify([sid,manual,excluded,draft,cfg,sig]);let savedSignature=localSignature();\n  const markSaved=()=>savedSignature=localSignature();\n  specialist.configure({dirty:()=>localSignature()!==savedSignature,save:()=>{render();commit()},blocking:()=>busy});",
            "const own=()=>{if(project!==owner||!$('#modal').open)": "const own=()=>{specialist.assertValid();if(project!==owner||!$('#modal').open)",
            "function action(fn){return async()=>{if(busy)return;busy=true;": "function action(fn){return async()=>{if(busy||!specialist.begin())return;busy=true;",
            "const buttons=$$('#modalBody button');buttons.forEach(b=>b.disabled=true);":
                "const buttons=[...$('#modalBody').querySelectorAll('button,input,select,textarea')].map(b=>[b,b.disabled]);buttons.forEach(([b])=>b.disabled=true);",
            "finally{busy=false;buttons.forEach(b=>{if(b.isConnected)b.disabled=false})}}}":
                "finally{busy=false;specialist.end();buttons.forEach(([b,disabled])=>{if(b.isConnected)b.disabled=disabled})}}}",
            "const d=getProfileFields();": "const d=getProfileFields($);",
            "if(isNew){bindProfileFields();": "if(isNew){bindProfileFields(undefined,$);",
            "max:d.profile.max,throw:d.throw});$('#pjRemember')": "max:d.profile.max,throw:d.throw},$);$('#pjRemember')",
            "document.getElementById('iceSurface0528').hyPlan=draft": "$('#iceSurface0528').hyPlan=draft",
            "status(o.name+' уже сохранён как Screen2 OBJ.');return": "markSaved();status(o.name+' уже сохранён как Screen2 OBJ.');return",
            "sig=project.ice0528.signature;status(o.name+' сохранён": "sig=project.ice0528.signature;markSaved();status(o.name+' сохранён",
            "sid=$('#iceSurface0528').value;surfaceDefaults();readMap();draft=null;sig=null;manual=[];excluded=[];render()": "if(specialist.dirty()&&!confirm('Отменить черновик текущей поверхности?')){$('#iceSurface0528').value=sid;return}sid=$('#iceSurface0528').value;surfaceDefaults();readMap();draft=null;sig=null;manual=[];excluded=[];markSaved();render()",
            "$('#modal').close();openIce0528();return false": "sid=p.id;readMap();draft=null;sig=null;manual=[];excluded=[];markSaved();render();return false",
            "const p=make('surface',n,{width:w,height:h,pxW,pxH,rot:[-90,0,0]});change(":
                "if(specialist.dirty()&&!confirm('Отменить предыдущий черновик калибровки и создать новую поверхность?'))return false;const p=make('surface',n,{width:w,height:h,pxW,pxH,rot:[-90,0,0]});change(",
            "return false},'Create')});": "return false},'Create');$('#modalCancel').onclick=render});",
            "draft=null;sig=null;render()}});": "draft=null;sig=null;markSaved();render()}});",
            "iceTestMedia0528(o,a.result);": "iceTestMedia0528(o,a.result,change);",
            "existing.some(p=>iceLocked0528(p)||(Array.isArray(p.targetIds058)":
                "existing.some(p=>iceLocked0528(p)||window.alphaObjectSelection?.locked(p)||(Array.isArray(p.targetIds058)",
            "const o=source();if(!o)throw Error('Выбери поверхность для преобразования.');":
                "const o=source();if(!o)throw Error('Выбери поверхность для преобразования.');if(window.alphaObjectSelection?.locked(o))throw Error('Поверхность заблокирована.');",
            "if(lock||!o)throw Error('Выбери незаблокированный лёд');if(confirm(":
                "if(lock||!o||window.alphaObjectSelection?.locked(o)||project.objects.some(p=>p.visible&&p.type==='projector'&&window.alphaObjectSelection?.locked(p)))throw Error('Выбери незаблокированную поверхность и проекторы.');if(confirm(",
            "  }\n  render()\n }\n": "  }\n  render();markSaved()\n }\n",
        }
        for old, new in ice_hooks.items():
            old_bytes, new_bytes = old.encode(), new.encode()
            if ice.count(old_bytes) != 1:
                raise ValueError('Cannot identify Ice specialist hook: ' + old)
            ice = ice.replace(old_bytes, new_bytes, 1)
        data = data[:ice_begin] + ice + data[ice_end:]
        ice_media_hooks = {
            b'function iceTestMedia0528(o,a){': b'function iceTestMedia0528(o,a,mutate=change){',
            b'uvLimit0514(assets);change(()=>project.media=[...mediaAssets(),...assets]);': b'uvLimit0514(assets);mutate(()=>project.media=[...mediaAssets(),...assets]);',
        }
        for old, new in ice_media_hooks.items():
            if data.count(old) != 1:
                raise ValueError('Cannot identify Ice media hook: ' + old.decode())
            data = data.replace(old, new, 1)
        layer_rows = b"$$('[data-layer]').forEach(b=>b.onclick="
        if data.count(layer_rows) != 1:
            raise ValueError('Cannot identify composition layer selector')
        data = data.replace(layer_rows, b"$$('#layers [data-layer]').forEach(b=>b.onclick=", 1)
        lock_hooks = {
            b'function checkpoint(){history.push(snapshot0214(project));': b'function checkpoint(before=snapshot0214(project)){history.push(before);',
            b'function change(fn){checkpoint();fn();renderAll()}':
                b"function change(fn){const guard=window.alphaObjectSelection?.beginProtectedChange();if(!guard){checkpoint();fn();renderAll();return}if(guard.nested){fn();return}try{checkpoint(guard.before);fn();guard.check()}catch(error){guard.restore();guard.finish();renderAll();say(error.message,'warn');throw error}finally{guard.finish()}renderAll()}",
            b'change(()=>ps.forEach(o=>o.roll=wrapRoll(o.roll+delta)))':
                b'if(window.alphaObjectSelection&&!window.alphaObjectSelection.allow(ps))return;change(()=>ps.forEach(o=>o.roll=wrapRoll(o.roll+delta)))',
            b'change(()=>ps.forEach(o=>perpendicular(o)))':
                b'if(window.alphaObjectSelection&&!window.alphaObjectSelection.allow(ps))return;change(()=>ps.forEach(o=>perpendicular(o)))',
            b'change(()=>{for(let q of plan.result){let o=project.objects.find(x=>x.id===q.id);':
                b'window.alphaObjectSelection?.assertUnlocked(plan.result.map(q=>project.objects.find(x=>x.id===q.id)));change(()=>{for(let q of plan.result){let o=project.objects.find(x=>x.id===q.id);',
            b'change(()=>{project.target=target;for(let v of result.best){':
                b'window.alphaObjectSelection?.assertUnlocked(result.best.map(q=>project.objects.find(x=>x.id===q.id)));change(()=>{project.target=target;for(let v of result.best){',
            b'change(()=>{projectionSelection=ids;selected=list.find(o=>o.id===selected)?.id||list[0].id;':
                b'window.alphaObjectSelection?.assertUnlocked(list);change(()=>{projectionSelection=ids;selected=list.find(o=>o.id===selected)?.id||list[0].id;',
            b'change(()=>{project.autoBlend019={target:p.t.id,ids:ps.map(o=>o.id),overlap:v};':
                b'window.alphaObjectSelection?.assertUnlocked(ps);change(()=>{project.autoBlend019={target:p.t.id,ids:ps.map(o=>o.id),overlap:v};',
            b"$('#disableBlend019').onclick=()=>{change(()=>delete project.autoBlend019);":
                b"$('#disableBlend019').onclick=()=>{if(window.alphaObjectSelection&&!window.alphaObjectSelection.allow(project.objects.filter(o=>project.autoBlend019?.ids?.includes(o.id))))return;change(()=>delete project.autoBlend019);",
            b'if(!cancel&&end.some((v,i)=>Math.abs(v-p.pos[i])>1e-8))':
                b'if(!cancel&&(!window.alphaObjectSelection||window.alphaObjectSelection.allow([o,...(p.members||[]).map(m=>m.o)]))&&end.some((v,i)=>Math.abs(v-p.pos[i])>1e-8))',
            b'if(!cancel&&(Math.hypot(...sub(aim,p.old.aim))>1e-8||Math.abs(roll-p.old.roll)>1e-8))':
                b'if(!cancel&&(!window.alphaObjectSelection||window.alphaObjectSelection.allow([p.o,...(p.members||[]).map(m=>m.o)]))&&(Math.hypot(...sub(aim,p.old.aim))>1e-8||Math.abs(roll-p.old.roll)>1e-8))',
        }
        for needle, replacement in lock_hooks.items():
            if data.count(needle) != 1:
                raise ValueError('Cannot identify object lock hook: ' + needle.decode())
            data = data.replace(needle, replacement, 1)
        local_editor_hooks = {
            b"previewClean||$('#modal').open||pointer||mapDrag||feedDrag||rotatePick":
                b"previewClean||($('#modal').open&&(!window.alphaLegacyDialog||window.alphaLegacyDialog.blocksScene(e)))||pointer||mapDrag||feedDrag||rotatePick",
            b"busy||homeBusy300||$$('dialog').some(d=>d.open)":
                b"busy||homeBusy300||$$('dialog').some(d=>d.open&&!window.alphaLegacyDialog?.isFloating(d))",
        }
        for needle, replacement in local_editor_hooks.items():
            if data.count(needle) != 1:
                raise ValueError('Cannot identify nonmodal editor hook: ' + needle.decode())
            data = data.replace(needle, replacement, 1)
        fit_objects = b"function fit(){let pts=[];for(let o of project.objects.filter(o=>o.visible))"
        if data.count(fit_objects) != 1:
            raise ValueError('Cannot identify Stage fit command')
        data = data.replace(fit_objects, b"function fit(objects){let pts=[];for(let o of (Array.isArray(objects)?objects:project.objects).filter(o=>o.visible))", 1)
        modules = ['numeric.js', 'floating.js', 'object_editors.js', 'stage_tools.js', 'views.js', 'timeline.js', 'mapping_draft.js', 'projection_tools.js', 'feeds_outputs.js', 'designer_sync.js', 'specialist_tools.js', 'workspaces.js', 'object_selection.js', 'auxiliary_tools.js', 'design_system.js', 'detached_tools.js', 'local_editors.js', 'command_menu.js', 'locale.js']
        scripts = []
        for name in modules:
            source = (REPO / 'updates/alpha' / name).read_bytes()
            if b'</script' in source.lower():
                raise ValueError('Invalid Alpha module: ' + name)
            scripts.append(b'<script>\n' + source + b'\n</script>')
        # Alpha-only code lives outside the stable updater's integration block.
        prefix, closing = data.rsplit(b'</body>', 1)
        data = prefix + b'\n'.join(scripts) + b'</body>' + closing
        seed.write_bytes(data)
        bridge = res / 'bridge.py'
        text = bridge.read_text()
        text, changes = re.subn(r"(?m)^VERSION\s*=\s*['\"]"+re.escape(base_version)+r"['\"]", "VERSION = '1.0.1'", text, count=1)
        if changes != 1:
            raise ValueError('Cannot identify native bridge version')
        needle = "                        from d3pb_mapping_update import update"
        if text.count(needle) != 1:
            raise ValueError('Cannot identify legacy update route')
        refusal = "                        raise ValueError('Legacy updates are disabled in this preview')\n"
        if refusal not in text:
            text = text.replace(needle, refusal + needle, 1)
        # Refuse legacy updater endpoints before dispatch; Alpha has no stable updater.
        dispatch = '            with LOCK:\n'
        if text.count(dispatch) != 1:
            raise ValueError('Cannot identify bridge dispatch')
        text = text.replace(dispatch, dispatch + "                if path.startswith('/bridge/update/'):\n                    raise ValueError('Updates are disabled in 1.0.1')\n", 1)
        text = text.replace("'Application Support'/'D3 Project Builder'", "'Application Support'/'" + TITLE + "'")
        compile(text, str(bridge), 'exec')
        bridge.write_text(text)
        swift = (REPO / 'native/macos/D3PBDesktop.swift').read_text()
        swift = swift.replace('8766', PORT).replace('D3 Project Builder', TITLE)
        needle = '        env["PYTHONUNBUFFERED"] = "1"'
        if swift.count(needle) != 1:
            raise ValueError('Cannot identify native environment')
        swift = swift.replace(needle, needle+'\n        env["D3PB_PREVIEW"] = "preview101"\n        env["D3PB_HOME"] = support.path',1)
        needle = '        try fm.createDirectory(at: support, withIntermediateDirectories: true)'
        if swift.count(needle) != 1:
            raise ValueError('Cannot identify preview editor directory')
        swift = swift.replace(needle, needle + '''
        let previewPage = support.appendingPathComponent(seed.lastPathComponent)
        let candidatePage = try Data(contentsOf: seed)
        if (try? Data(contentsOf: previewPage)) != candidatePage {
            try candidatePage.write(to: previewPage, options: .atomic)
        }''', 1)
        native_hooks = {
            '        quitting = true\n        web.callAsyncJavaScript(': '        quitting = true\n        window.makeKeyAndOrderFront(nil)\n        web.callAsyncJavaScript(',
            '                    let a = NSAlert(); a.messageText = "Project not saved or operation active";':
                '                    if case .success(let value) = result, (value as? String) == "cancelled" { return }\n                    let a = NSAlert(); a.messageText = "Project not saved or operation active";',
            '    private var window: NSWindow!': '    private let alphaTools = AlphaToolWindows()\n    private var window: NSWindow!',
            'config.preferences.javaScriptCanOpenWindowsAutomatically = false': 'config.preferences.javaScriptCanOpenWindowsAutomatically = true',
            '        guard message.name == "d3pbNative", message.frameInfo.isMainFrame,':
                '        if alphaTools.handle(message) { return }\n        guard message.name == "d3pbNative", message.frameInfo.isMainFrame,',
            '        if let url = navigationAction.request.url, ["http", "https"].contains(url.scheme ?? ""), !local(url) { NSWorkspace.shared.open(url) }':
                '        if webView === web, local(web.url), let child = alphaTools.create(webView, configuration: configuration, action: navigationAction, features: windowFeatures) { return child }\n        if let url = navigationAction.request.url, ["http", "https"].contains(url.scheme ?? ""), !local(url) { NSWorkspace.shared.open(url) }',
        }
        for needle, replacement in native_hooks.items():
            if swift.count(needle) != 1:
                raise ValueError('Cannot identify native window hook: ' + needle)
            swift = swift.replace(needle, replacement, 1)
        swift += '\n' + (REPO / 'native/macos/AlphaToolWindows.swift').read_text()
        host = res / 'D3PBDesktop.swift'
        host.write_text(swift)
        launcher = contents / 'MacOS' / original['CFBundleExecutable']
        check('/usr/bin/xcrun', 'swiftc', '-O', '-module-cache-path', str(stage / 'module-cache'),
              '-o', launcher, host)
        check('/usr/bin/codesign', '--force', '--sign', '-', app)
        check('/usr/bin/codesign', '--verify', '--deep', '--strict', app)
        for part in (bundle, python):
            print(hashlib.sha256(part).hexdigest())
        app.rename(output)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    build(args.base.resolve(),args.destination.absolute())
