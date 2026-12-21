import json, math, re, base64, ntpath, threading, os
SHOW_VERSION='1.0.0'
SHOW_UPDATE_LOCK=threading.Lock()
APP_FOLDER='D3 Project Builder 1.0.0 Alpha'
SUPPORT_FOLDER=APP_FOLDER
from d3pb_show037 import REMOTE as OLD, valid_text, integer, number, name, show037
# Fixed, typed remote operations only. No user-supplied code.
REMOTE=OLD.split("if operation=='probe':",1)[0]+"\ncheck_identity()\nimport d3\ndef ice_cal_locked0528(p):\n    # Fail closed when this Designer build cannot expose its QuickCal state.\n    try:\n        c=p.config\n        if bool(c.usingAutoCalibration()) or int(c.numReferencePointsForCurrentPose)>0:return True\n        return any(len(list(cp.singlePosePoints))>0 for cp in list(c._points))\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError):return True\n\nif operation=='asset':\n    import base64\ndef fs_text(v):\n    # d3 path objects can expose UTF-8 bytes under legacy embedded Python.\n    if isinstance(v, bytes):\n        try: return v.decode('utf-8')\n        except UnicodeDecodeError: return v.decode('mbcs')\n    try:\n        if isinstance(v, unicode): return v\n    except NameError: pass\n    return fs_text(str(v)) if not isinstance(v,str) else v\ndef verified_root():\n    base=os.path.normcase(os.path.realpath(fs_text(d3.paths.appProjectDirectory)))\n    root=os.path.realpath(fs_text(q['root']))\n    rk=os.path.normcase(root)\n    def pname(s):\n        return os.path.basename(os.path.normpath(s)).lower().rsplit('.d3',1)[0]\n    if not rk.startswith(base.rstrip(os.sep)+os.sep) or pname(root)!=pname(fs_text(project_name)) or not os.path.isdir(os.path.join(root,'objects','Mesh')):\n        raise ValueError('Wrong active project root. Use Open Project Folder.')\n    return root\nif operation=='verifyRoot':\n    root=verified_root()\n    return {'show0310':True,'status':'ROOT_OK','identity':identity,'root':root}\ndef resource_match(cls, filename):\n    # A generated unique filename is used so pre-existing unrelated resources cannot be selected.\n    stem=filename.rsplit('.',1)[0].lower()\n    def match(c):\n        k=key(c)\n        return k==stem or k==filename.lower()\n    a=[c for c in resourceManager.allResources(cls) if match(c)]\n    if len(a)>1: raise ValueError('Ambiguous resource '+filename)\n    return a[0] if a else None\nif operation=='asset':\n    root=verified_root()\n    folder=os.path.realpath(os.path.join(root,'objects',q['folder']))\n    if not os.path.isdir(folder) or not os.path.normcase(folder).startswith(os.path.normcase(root)+os.sep):\n        raise ValueError('Media folder unavailable: '+q['folder'])\n    filename='d3pb_'+q['sha']+q['ext']\n    dest=os.path.join(folder,filename)\n    def digest(p):\n        h=hashlib.sha256()\n        with open(p,'rb') as f:\n            while True:\n                b=f.read(1024*1024)\n                if not b: break\n                h.update(b)\n        return h.hexdigest()\n    if os.path.exists(dest):\n        if not os.path.isfile(dest) or os.path.getsize(dest)!=q['total'] or digest(dest)!=q['sha']:\n            raise ValueError('Existing file differs; no overwrite')\n    else:\n        # Temporary staging file in the project internal directory, never in the watched media folder.\n        internal=os.path.realpath(os.path.join(root,'internal'))\n        if not os.path.isdir(internal) or not os.path.normcase(internal).startswith(os.path.normcase(root)+os.sep):\n            raise ValueError('Internal directory unavailable')\n        temp=os.path.join(internal,'d3pb_'+q['folder'].lower()+'_'+q['sha']+'.part')\n        data=base64.b64decode(q['data'])\n        off=q['offset']\n        if not os.path.exists(temp):\n            if off!=0: raise ValueError('Upload must start at zero')\n            fd=os.open(temp,os.O_WRONLY|os.O_CREAT|os.O_EXCL|getattr(os,'O_BINARY',0))\n            os.close(fd)\n        length=os.path.getsize(temp)\n        if length==off:\n            with open(temp,'ab') as f: f.write(data)\n        elif length>=off+len(data):\n            with open(temp,'rb') as f:\n                f.seek(off)\n                if f.read(len(data))!=data: raise ValueError('Upload conflict')\n        else: raise ValueError('Unexpected upload offset')\n        length=os.path.getsize(temp)\n        if length<q['total']: return {'show0310':True,'status':'PART','received':length}\n        if length!=q['total'] or digest(temp)!=q['sha']: raise ValueError('Upload checksum mismatch')\n        if os.path.exists(dest): raise ValueError('Destination appeared during upload')\n        os.rename(temp,dest)\n    cls=DxTexture if q['folder']=='DxTexture' else VideoClip\n    res=resource_match(cls,filename)\n    if res and q['folder']=='VideoFile':\n        if not str(res.enabledVersion) or min(xy(res.fileFrameSize))<=0: res=None\n    return {'show0310':True,'status':'READY' if res else 'WAIT_REOPEN','filename':filename,'resource':path(res) if res else None}\ndef read_rows(f):\n    return [dict(source=path(r.referenceDisplay) if r.referenceDisplay else '',head=int(r.head),src=rect(r.rect),dst=rect(r.screenRect),rotation=int(r.rotationIndex),mask=path(r.mask) if r.mask else '') for r in f.feedRects]\ndef add_rect(f):\n    before=[uid(x) for x in f.feedRects]\n    r=FeedRect()\n    markDirty(r)\n    f.add(r)\n    new=[x for x in f.feedRects if uid(x) not in before]\n    if len(new)!=1 or len(list(f.feedRects))!=len(before)+1:\n        raise ValueError('Cannot identify new FeedRect after add(rect)')\n    return new[0]\ndef texture(p):\n    if not p: return None\n    a=[x for x in resourceManager.allResources(DxTexture) if path(x)==p]\n    if len(a)!=1: raise ValueError('Mask resource not loaded: '+p)\n    return a[0]\ndef projection():\n    print('D3PB 0311: resolve screen')\n    o=resolve(q['name'])\n    if not near(xy(o.resolution),q['full']): raise ValueError('Screen resolution differs')\n    if not any(path(o)==path(x) for x in list(st.ledScreens)+list(st.surfaces)): raise ValueError('Target is not a screen')\n    rows=[]\n    for a in q['regions']:\n        dst=list(a['dst'])\n        if q['units']=='normalized':\n            dst=[v/float(q['full'][i%2]) for i,v in enumerate(dst)]\n        rows.append(dict(source=path(o),head=0,src=a['src'],dst=dst,rotation=0,mask=a['mask']))\n    mask=texture(q['mask'])\n    masks=[texture(a['mask']) for a in q['regions']]\n    # Human-readable names. Never overwrite an unrelated or in-use mapping.\n    import re\n    base='mapping_'+re.sub(r'[^a-z0-9_]+','_',q['name'].lower()).strip('_')[:80]\n    if base=='mapping_': raise ValueError('Screen name must contain Latin letters or digits')\n    def verify(m,fp):\n        if not near(xy(m.resolution),q['canvas']) or [path(x) for x in m.screens]!=[path(o)] or not m.feed_scene or path(m.feed_scene)!=fp:\n            raise ValueError('Mapping readback mismatch')\n        if (path(m.mask) if m.mask else '')!=q['mask']: raise ValueError('Mapping mask readback mismatch')\n        actual=read_rows(m.feed_scene)\n        if len(actual)!=len(rows): raise ValueError('Feed rectangle count mismatch')\n        for a,b in zip(actual,rows):\n            if a['source']!=b['source'] or a['head']!=b['head'] or a['rotation']!=b['rotation'] or a['mask']!=b['mask'] or not near(a['src'],b['src']) or not near(a['dst'],b['dst']):\n                raise ValueError('Feed rectangle readback mismatch')\n        return actual\n    all_maps={path(m):m for m in resourceManager.allResources(FeedProjection)}\n    free=None\n    # Search all named revisions for an exact match before reserving the first free slot.\n    for i in range(1,101):\n        label=base if i==1 else base+'_v%02d'%i\n        mp='objects/feedprojection/'+label+'.apx'\n        fp='objects/feedscene/'+label+'.apx'\n        if mp in all_maps:\n            try: return all_maps[mp],verify(all_maps[mp],fp),'EXISTING'\n            except (ValueError,AttributeError): continue\n        if free is None and not resourceManager.exists(mp) and not resourceManager.exists(fp):\n            free=(mp,fp)\n    if free is None: raise ValueError('No available Mapping name')\n    mp,fp=free\n    print('D3PB 0311: create FeedScene')\n    f=resourceManager.loadOrCreate(fp,FeedScene)\n    print('D3PB 0311: create FeedProjection')\n    m=resourceManager.loadOrCreate(mp,FeedProjection)\n    markDirty(f);markDirty(m)\n    if list(f.feedRects): raise ValueError('New FeedScene is not empty')\n    if list(m.screens) and [path(x) for x in m.screens]!=[path(o)]: raise ValueError('New mapping has unrelated screens')\n    try:\n        print('D3PB 0311: configure virtual head')\n        configs=list(f.headConfigs)\n        if not configs:\n            f.ensureHeadConfig(0,Int2(*q['canvas']))\n        configs=list(f.headConfigs)\n        if not configs or not near(xy(configs[0].resolution),q['canvas']): raise ValueError('Virtual head resolution mismatch')\n        print('D3PB 0311: bind projection')\n        if not list(m.screens): m.screens.append(o)\n        m.resolution=Vec2(*q['canvas'])\n        m.feed_scene=f\n        if mask: m.mask=mask\n        for a,tex in zip(rows,masks):\n            print('D3PB 0311: add rect')\n            r=add_rect(f);markDirty(r);r.referenceDisplay=o;r.head=0;r.lock_sizes=False;r.rotationIndex=0\n            print('D3PB 0311: set rect')\n            r.rect=Rect(*a['src']);r.screenRect=Rect(*a['dst'])\n            if tex: r.mask=tex\n        print('D3PB 0311: verify rectangles')\n        actual=verify(m,fp)\n        save(f);save(m)\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError):\n        for r in list(f.feedRects): f.remove(r)\n        # New unreferenced mapping resources may remain; never remove a pre-existing resource.\n        raise\n    return m,actual,'CREATED'\n\n\nif operation=='trackCreate051':\n    # Track resources are independent; never switch the current transport.\n    verified_root()\n    n=q['trackName'].lower()\n    target='objects/track/'+n+'.apx'\n    matches=[t for t in resourceManager.allResources(Track) if key(t)==n]\n    if len(matches)>1:raise ValueError('Ambiguous Track name; no change')\n    if matches:\n        t=matches[0]\n        if float(t.lengthInSec)+.001<q['seconds']:raise ValueError('Existing Track too short; not extended')\n        return {'show0310':True,'status':'EXISTING','track':{'name':key(t),'path':path(t),'uid':uid(t),'length':float(t.lengthInBeats),'seconds':float(t.lengthInSec)}}\n    if resourceManager.exists(target):raise ValueError('Unloaded Track resource exists; reopen project')\n    t=resourceManager.loadOrCreate(target,Track)\n    if path(t)!=target or list(t.layers):raise ValueError('Unexpected Track resource; not modified')\n    try:\n        markDirty(t)\n        bpm=float(t.bpm)\n        if not 1<=bpm<=600:\n            t.bpm=60.0;bpm=float(t.bpm)\n        t.lengthInBeats=float(q['seconds'])*bpm/60.0\n        if abs(float(t.lengthInSec)-q['seconds'])>.05 or abs(float(t.timeToBeat(q['seconds']))-float(t.lengthInBeats))>.05:\n            raise ValueError('New Track timing readback mismatch')\n        save(t)\n        matches=[a for a in resourceManager.allResources(Track) if path(a)==target]\n        if len(matches)!=1 or uid(matches[0])!=uid(t):raise ValueError('Track resource registration not confirmed')\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n        return {'show0310':True,'status':'TRACK_PARTIAL','trackPath':target,'message':str(e)}\n    return {'show0310':True,'status':'CREATED','track':{'name':key(t),'path':path(t),'uid':uid(t),'length':float(t.lengthInBeats),'seconds':float(t.lengthInSec)}}\n\n# Ice Calibration Studio 0.5.28; explicit readback before/after any write.\ndef ice_vec0528(v):\n    return [float(v.x),float(v.y),float(v.z)]\ndef ice_cal0528(p):\n    c=p.config\n    count=int(c.numReferencePointsForCurrentPose)\n    auto=bool(c.usingAutoCalibration())\n    rows=[]\n    for cp in list(c._points):\n        pt=cp.point\n        sp=list(cp.singlePosePoints)\n        row={'uid':uid(pt),'name':key(pt),'poses':len(sp)}\n        if len(sp)==1:\n            row['pixel']=xy(sp[0].rasterPos)\n        try:row['status']=int(c.getReferencePointStatus(pt))\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError):pass\n        rows.append(row)\n    return {'uid':uid(p),'name':key(p),'path':path(p),'resolution':xy(p.resolution),'lineups':count,'auto':auto,'required':int(c.nMinLineUps),'method':str(c.calibMethodUsed),'errors':ice_vec0528(c.calibrationErrors),'position':ice_vec0528(p.configPosition),'rotation':ice_vec0528(p.configRotation),'aim':ice_vec0528(p.configLookAt),'throw':float(p.configThrowRatio),'shift':xy(p.configLensShift),'screens':[path(s) for s in p.screens],'points':rows,'blend':int(p.autoSoftEdge),'snapshot':int(p.autoSoftEdgeSnapshotted),'blendMode':int(p.includeOrExclude),'blendList':[uid(x) for x in p.dseExclude]}\ndef ice_refs0528():\n    return list(st.stageReferencePoints.allPoints())\ndef ice_ref_row0528(r):\n    par=r.trueParent\n    return {'uid':uid(r),'name':key(r),'path':path(r),'world':ice_vec0528(r.worldPos),'parent':uid(par) if par is not None else '', 'used':bool(r.isInUse())}\ndef ice_screen0528(q):\n    a=[s for s in st.displays if isinstance(s,Screen2) and uid(s)==q['surfaceUid'] and path(s).lower()==q['surfacePath'].lower()]\n    if len(a)!=1:raise ValueError('Ice Screen2 identity changed')\n    return a[0]\nif operation=='iceAudit0528':\n    rows=[];refs=[]\n    for p in st.projectors:\n        try:rows.append(ice_cal0528(p))\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:rows.append({'name':key(p),'uid':uid(p),'path':path(p),'error':str(e)})\n    for r in ice_refs0528():\n        try:refs.append(ice_ref_row0528(r))\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:refs.append({'name':key(r),'uid':uid(r),'error':str(e)})\n    return {'show0310':True,'status':'OK','identity':identity,'projectors':rows,'references':refs}\n\ndef ice_close0530(a,b,t=.0008):\n    return len(a)==len(b) and all(abs(x-y)<=t for x,y in zip(a,b))\ndef ice_stage_parent0530(obj,stage):\n    par=getattr(obj,'parent',None)\n    return not par or uid(par)==uid(stage)\ndef ice_validate_refs0530(s,stage,q):\n    # Local Euler angles can have equivalent representations. The world\n    # position of every actual imported marker vertex is the decisive check.\n    parent=getattr(s,'parent',None)\n    if not ice_stage_parent0530(s,stage):\n        raise ValueError('Ice surface has non-stage parent: '+str(path(parent))+'; no reference points written')\n    actual={'position':ice_vec0528(s.offset),'rotation':ice_vec0528(s.rotation),'scale':ice_vec0528(s.scale),'parent':path(parent) if parent else None}\n    if not ice_close0530(actual['scale'],[1,1,1]):\n        raise ValueError('Ice surface scale differs: '+str(actual)+'; no reference points written')\n    if not ice_close0530(xy(s.resolution),q['resolution']):\n        raise ValueError('Ice surface raster differs: '+str(xy(s.resolution))+' expected '+str(q['resolution']))\n    vertices=[ice_vec0528(v.pos) for v in s.mesh.verts]\n    if not vertices:raise ValueError('Ice mesh has no readable vertices')\n    mat=s.world\n    if not ice_close0530(ice_vec0528(mat.transform(Vec(0,0,0))),q['position']):\n        raise ValueError('Ice world origin differs: '+str(actual)+' expected '+str(q['position']))\n    for t in q['points']:\n        matches=[v for v in vertices if ice_close0530(v,t['local'])]\n        if not matches:raise ValueError('Missing actual mesh vertex: '+t['name']+' expected '+str(t['local'])+'; no reference points written')\n        world=ice_vec0528(mat.transform(Vec(*matches[0])))\n        if not ice_close0530(world,t['world']):\n            raise ValueError('World vertex mismatch '+t['name']+': actual '+str(world)+' expected '+str(t['world'])+'; transform '+str(actual)+'; no reference points written')\n\n    if q['points']:\n        # UV correspondence can be inspected without changing the imported mesh.\n        uvrows=[]\n        try:\n            for t in q['points']:\n                vv=[v for v in s.mesh.verts if ice_close0530(ice_vec0528(v.pos),t['local'])]\n                if vv:\n                    uvrows.append({'name':t['name'],'local':t['local'],'uv':xy(vv[0].texCoord)})\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n            actual['uvReadError']=str(e)\n        actual['uvSamples']=uvrows\n    return actual\n\n\ndef physical_devices090(m, f):\n    # Output 0 is the dedicated GUI. The driver reports modes in head order.\n    # Multiple extended displays require explicit operator binding.\n    if not m or not f or not state.feed or uid(state.feed)!=uid(f):\n        return dict(status='unknown',outputs=[])\n    try:\n        local=d3NetManager.localMachine\n        if not local or uid(local)!=uid(m) or not m.hasDedicatedGui or not m.isGuiVisible:\n            return dict(status='unknown',outputs=[])\n        adapters=m.findDisplayAdapterList()\n        modes=[str(o.mode) for o in adapters.allOutputs()]\n        if any(int(v.slot)!=-1 for v in adapters.allVfcs()):\n            return dict(status='unknown',outputs=[])\n        if len(modes)==1:return dict(status='none',outputs=[])\n        if not 2<=len(modes)<=32:return dict(status='ambiguous',outputs=[])\n        import re\n        outputs=[];heads=list(f.headConfigs)\n        status='missing'\n        for index,mode in enumerate(modes[1:],1):\n            if index>=len(heads):continue\n            cfg=heads[index]\n            size=re.match(r'^(\\d+)x(\\d+)@',mode)\n            if not size or xy(cfg.resolution)!=[int(i) for i in size.groups()]:\n                status='raster_mismatch';continue\n            label=fs_text(cfg.name)\n            if label.lower().startswith(('virtual','d3pb-v-','gui','desktop','operator','laptop')):\n                status='ambiguous';continue\n            outputs.append(dict(head=index,name='Output '+str(index),resolution=xy(cfg.resolution),mode=mode))\n        if outputs:status='confirmed' if len(modes)==2 else 'manual'\n        return dict(status=status,outputs=outputs,guiMode=modes[0])\n    except (Exception, ValueError, RuntimeError, TypeError, AttributeError, LookupError, NameError):\n        return dict(status='unknown',outputs=[])\n\nif operation=='calCursor090':\n    binding=q['projector']\n    candidates=[p for p in st.projectors if uid(p)==binding['uid'] and path(p)==binding['path']]\n    if len(candidates)!=1:raise ValueError('QuickCal projector changed')\n    p=candidates[0];c=p.config;t=c.background\n    action=q['action']\n    def restore090():\n        c.background=None\n        p.editingConfig(False)\n        d3.state.activeEditorMan.sendActiveGuiEditor(c,False)\n    if action=='stop':\n        if not t:return dict(show0310=True,status='CURSOR_STOPPED')\n        if uid(t)!=q['texture'] or path(t):raise ValueError('QuickCal background changed')\n        restore090()\n        return dict(show0310=True,status='CURSOR_STOPPED')\n    f=state.feed;m=d3NetManager.localMachine\n    if not f or not m or not m.feed or uid(m.feed)!=uid(f):raise ValueError('Local Feed Scene changed')\n    outputs=physical_devices090(m,f)['outputs']\n    expected=xy(p.resolution)\n    hits=[r for r in f.feedRects if r.referenceDisplay and uid(r.referenceDisplay)==uid(p)]\n    heads=[o['head'] for o in outputs if o['resolution']==expected]\n    if len(hits)!=1 or int(hits[0].head) not in heads:raise ValueError('Projector needs one confirmed direct physical output')\n    route=hits[0];head=int(route.head)\n    base=[0,0]+expected\n    if (sum(int(r.head)==head for r in f.feedRects)!=1 or int(route.rotationIndex)!=0 or route.mask or\n        int(route.renderMode)!=int(route.RenderNormal) or not near(rect(route.rect),base) or\n        not (near(rect(route.screenRect),base) or near(rect(route.screenRect),[0,0,1,1]))):\n        raise ValueError('Live cursor requires an exclusive uncropped unrotated output')\n    w,h=[int(v) for v in expected]\n    if w<2 or h<2 or w*h>9000000:raise ValueError('Unsupported cursor raster')\n    x,y=q['pixel']\n    if not (0<=x<w and 0<=y<h):raise ValueError('Cursor pixel outside raster')\n    if action=='start':\n        if t or p.guiState.isBeingEditedConfig or int(p.activeOutputMode)!=0:\n            raise ValueError('Close the existing QuickCal session before projecting the cursor')\n        t=d3.DxTexture()\n        t.resize(Int2(w,h))\n    elif not t or uid(t)!=q['texture'] or path(t) or list(xy(t.size))!=expected:\n        raise ValueError('Projected cursor session changed')\n    t.clear(d3.Colour.black)\n    writer=t.beginWritingPixels()\n    try:\n        # Fixed-size cross, clipped at the raster edges.\n        for u in range(-48,49):\n            for v in range(-1,2):\n                if 0<=x+u<w and 0<=y+v<h:t.store(x+u,y+v,d3.Colour.white)\n                if 0<=x+v<w and 0<=y+u<h:t.store(x+v,y+u,d3.Colour.white)\n    finally:\n        del writer\n    t.forceUpload()\n    if action=='start':\n        try:\n            c.background=t\n            d3.state.activeEditorMan.sendActiveGuiEditor(c,True)\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError):\n            restore090()\n            raise\n    if not c.background or uid(c.background)!=uid(t):\n        raise ValueError('Projected texture was not retained')\n    return dict(show0310=True,status='CURSOR_VISIBLE',texture=uid(t),pixel=[x,y],head=head)\n\nif operation=='calEditor090':\n    candidates=[p for p in st.projectors if uid(p)==q['projector']['uid'] and path(p)==q['projector']['path']]\n    if len(candidates)!=1:raise ValueError('Calibration projector changed')\n    p=candidates[0]\n    if q['open']:\n        f=state.feed;m=d3NetManager.localMachine\n        outputs=physical_devices090(m,f)['outputs']\n        heads=set(o['head'] for o in outputs)\n        hits=[r for r in f.feedRects if r.referenceDisplay and uid(r.referenceDisplay)==uid(p)] if f and m and uid(m.feed)==uid(f) else []\n        if not hits or any(int(r.head) not in heads for r in hits):\n            raise ValueError('Projector must be routed exclusively to confirmed external outputs')\n    d3.state.activeEditorMan.sendActiveGuiEditor(p.config,q['open'])\n    return dict(show0310=True,status='EDITOR_REQUESTED',identity=identity,projector=uid(p),open=q['open'])\n\nif operation in ('calRefs090','calLineup090'):\n    matches=[s for k,items in groups() if k!='projector' for s in items\n             if uid(s)==q['surface']['uid'] and path(s)==q['surface']['path']]\n    if len(matches)!=1:raise ValueError('Calibration target changed')\n    target=matches[0]\n    projectors=[]\n    for job in q['projectors']:\n        matches=[p for p in st.projectors if uid(p)==job['uid'] and path(p)==job['path']]\n        if len(matches)!=1:raise ValueError('Calibration projector changed')\n        p=matches[0]\n        if uid(target) not in [uid(s) for s in p.screens]:\n            raise ValueError('Calibration target is not assigned to '+key(p))\n        projectors.append(p)\n    mat=target.world\n    origin=ice_vec0528(mat.transform(Vec(0,0,0)))\n    axes=[[v[i]-origin[i] for i in range(3)] for v in\n          [ice_vec0528(mat.transform(Vec(*xyz))) for xyz in ((1,0,0),(0,1,0),(0,0,1))]]\n    def dot090(a,b):return sum(x*y for x,y in zip(a,b))\n    def cross090(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]\n    cofactors=[cross090(axes[1],axes[2]),cross090(axes[2],axes[0]),cross090(axes[0],axes[1])]\n    determinant=dot090(axes[0],cofactors[0])\n    if abs(determinant)<1e-10:raise ValueError('Singular calibration target transform')\n    refs=ice_refs0528()\n    jobs=[];existing=[];moves=[]\n    for point in q['points']:\n        matches=[r for r in refs if key(r)==point['name']]\n        if matches:\n            if len(matches)!=1:raise ValueError('Ambiguous reference point')\n            row=ice_ref_row0528(matches[0])\n            if row['parent']!=uid(target):raise ValueError('Existing reference differs: '+point['name'])\n            if not ice_close0530(row['world'],point['world']):\n                if operation!='calRefs090' or not q.get('editUnused') or row['used']:\n                    raise ValueError('Existing reference differs: '+point['name'])\n                delta=[a-b for a,b in zip(point['world'],origin)]\n                offset=[dot090(delta,c)/determinant for c in cofactors]\n                moves.append((row,point,offset))\n            else:existing.append(row)\n        else:\n            resource='objects/referencepoint/'+point['name']+'.apx'\n            if resourceManager.exists(resource):raise ValueError('Reference exists outside this Stage')\n            delta=[a-b for a,b in zip(point['world'],origin)]\n            offset=[dot090(delta,c)/determinant for c in cofactors]\n            jobs.append((point,resource,offset))\n    if operation=='calLineup090':\n        if jobs or len(existing)!=1 or len(projectors)!=1:raise ValueError('Transfer the reference point first')\n        r=existing[0];p=ice_cal0528(projectors[0]);x,y=q['pixel']\n        if x>=p['resolution'][0] or y>=p['resolution'][1]:raise ValueError('Pixel outside projector raster')\n        old=[row for row in p['points'] if row['uid']==r['uid']]\n        if len(old)>1 or any(row['poses']>1 for row in old):raise ValueError('Multiple QuickCal poses')\n        return dict(show0310=True,status='LINEUP_TARGET',identity=identity,projector=p,reference=r,previous=old)\n    stamp=hashlib.sha256(json.dumps([identity,q['surface'],q['projectors'],q['points'],origin,axes,existing,jobs,moves],sort_keys=True).encode('utf-8')).hexdigest()\n    if not q['stamp']:\n        return dict(show0310=True,status='REFS_PREVIEW',stamp=stamp,existing=existing,create=[t[0]['name'] for t in jobs],move=[dict(name=p['name'],before=r['world'],after=p['world']) for r,p,_ in moves])\n    if stamp!=q['stamp']:raise ValueError('Calibration target or reference points changed since preview')\n    added=[];changed=[]\n    try:\n        for row,point,offset in moves:\n            r=next(r for r in refs if uid(r)==row['uid'])\n            if r.isInUse() or not ice_close0530(ice_vec0528(r.worldPos),row['world']):raise ValueError('Reference changed after preview')\n            changed.append((r,ice_vec0528(r.offset),row['world']))\n            markDirty(r);r.offset=Vec(*offset);save(r)\n            if not ice_close0530(ice_vec0528(r.worldPos),point['world']):raise ValueError('Moved reference readback differs')\n        for point,resource,offset in jobs:\n            r=resourceManager.loadOrCreate(resource,d3.ReferencePoint)\n            if not isinstance(r,d3.ReferencePoint):raise ValueError('Unexpected resource type')\n            markDirty(r);markDirty(st)\n            r.trueParent=target;r.offset=Vec(*offset)\n            st.addReferencePoint(r);added.append(r)\n            row=ice_ref_row0528(r)\n            if row['parent']!=uid(target) or not ice_close0530(row['world'],point['world']):\n                raise ValueError('Reference point world readback differs')\n            save(r)\n        if added:save(st)\n    except (Exception, ValueError, RuntimeError, TypeError, AttributeError, LookupError, IOError) as error:\n        failures=[]\n        for r,offset,previous in reversed(changed):\n            try:\n                markDirty(r);r.offset=Vec(*offset);save(r)\n                if not ice_close0530(ice_vec0528(r.worldPos),previous):raise ValueError('Reference rollback mismatch')\n            except (Exception, ValueError, RuntimeError, TypeError, AttributeError, LookupError, IOError) as rollback:\n                failures.append(str(rollback))\n        return dict(show0310=True,status='REFS_PARTIAL',message=str(error),added=[uid(r) for r in added],rollbackErrors=failures)\n    names=set(point['name'] for point in q['points'])\n    rows=[ice_ref_row0528(r) for r in ice_refs0528() if key(r) in names]\n    if len(rows)!=len(names) or any(row['parent']!=uid(target) or\n        not ice_close0530(row['world'],next(t['world'] for t in q['points'] if t['name']==row['name'])) for row in rows):\n        raise ValueError('Reference point readback differs')\n    return dict(show0310=True,status='APPLIED',references=rows)\n\nif operation=='icePose0531':\n    s=ice_screen0528(q)\n    try:\n        actual=ice_validate_refs0530(s,st,q)\n        return {'show0310':True,'status':'EXISTING','transform':actual,'verifiedVertices':len(q['points'])}\n    except ValueError as e:\n        reason=str(e)\n    # Never move existing points or calibrated surfaces. Only correct the\n    # specific observed X-angle convention on canonical horizontal ice.\n    if not ice_stage_parent0530(s,st) or not ice_close0530(ice_vec0528(s.offset),q['position']) or not ice_close0530(ice_vec0528(s.scale),[1,1,1]) or not ice_close0530(xy(s.resolution),q['resolution']):\n        raise ValueError('Ice pose differs beyond the supported rotation correction: '+reason)\n    old=ice_vec0528(s.rotation);new=q['rotation']\n    if not (abs(abs(new[0])-90)<.00001 and abs(new[1])<.00001 and abs(new[2])<.00001 and ice_close0530(old,[-new[0],0,0])):\n        raise ValueError('Unsupported ice rotation: '+reason)\n    if any(ice_ref_row0528(t)['parent']==uid(s) for t in ice_refs0528()):\n        raise ValueError('Existing ice Reference Points; pose preserved')\n    if any(any(uid(x)==uid(s) for x in p.screens) and ice_cal_locked0528(p) for p in st.projectors):\n        raise ValueError('Existing QuickCal; ice pose preserved')\n    if q['preview']:\n        return {'show0310':True,'status':'POSE_PREVIEW','before':old,'desired':new,'reason':reason}\n    try:\n        markDirty(s);s.rotation=Vec(*new)\n        actual=ice_validate_refs0530(s,st,q)\n        save(s)\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n        try:\n            s.rotation=Vec(*old);save(s)\n            if not ice_close0530(ice_vec0528(s.rotation),old):raise ValueError('Rotation rollback differs')\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as rb:\n            return {'show0310':True,'status':'POSE_ROLLBACK_FAILED','message':str(e),'rollback':str(rb)}\n        return {'show0310':True,'status':'POSE_RESTORED','message':str(e)}\n    return {'show0310':True,'status':'APPLIED','transform':actual,'verifiedVertices':len(q['points'])}\n\nif operation=='iceRefs0528':\n    s=ice_screen0528(q)\n    close=ice_close0530\n    actual=ice_validate_refs0530(s,st,q)\n    refs=ice_refs0528()\n    allrefs=resourceManager.allResources(d3.ReferencePoint)\n    jobs=[];existing=[]\n    for t in q['points']:\n        name=t['name'].lower()\n        matches=[r for r in refs if key(r)==name]\n        if len(matches)>1:raise ValueError('Duplicate stage reference: '+name)\n        if matches:\n            row=ice_ref_row0528(matches[0])\n            if not close(row['world'],t['world']) or row['parent']!=uid(s):raise ValueError('Existing reference differs: '+name+'; preserved')\n            existing.append(row);continue\n        resource='objects/referencepoint/'+name+'.apx'\n        if resourceManager.exists(resource) or any(key(r)==name for r in allrefs):raise ValueError('Reference resource exists outside stage: '+name+'; preserved')\n        jobs.append((t,resource))\n    if q['preview']:\n        return {'show0310':True,'status':'REFS_PREVIEW','surface':path(s),'transform':actual,'verifiedVertices':len(q['points']),'existing':existing,'create':[t['name'] for t,r in jobs]}\n    if not jobs:return {'show0310':True,'status':'EXISTING','references':existing}\n    # Create only missing points. Never remove/modify pre-existing reference points.\n    created=[];pending=None\n    try:\n        for t,resource in jobs:\n            pending=resourceManager.loadOrCreate(resource,d3.ReferencePoint)\n            if not isinstance(pending,d3.ReferencePoint):raise ValueError('ReferencePoint resource class mismatch')\n            markDirty(pending);markDirty(st)\n            pending.trueParent=s\n            pending.offset=Vec(*t['local'])\n            st.addReferencePoint(pending)\n            row=ice_ref_row0528(pending)\n            if row['parent']!=uid(s) or not close(row['world'],t['world']):raise ValueError('Reference point world readback mismatch: '+t['name'])\n            save(pending);created.append(row);pending=None\n        save(st)\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n        # Keep successfully created points for inspection; detach only the failed,\n        # newly created point if it is unused. Do not delete any APX resource.\n        rollback=''\n        if pending is not None:\n            try:\n                if not pending.isInUse() and any(uid(r)==uid(pending) for r in ice_refs0528()):st.removeReferencePoint(pending)\n                save(st)\n            except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as rb:rollback=str(rb)\n        return {'show0310':True,'status':'REFS_PARTIAL','message':str(e),'rollback':rollback,'references':existing+created,'pending':path(pending) if pending is not None else ''}\n    final=ice_refs0528()\n    for row in existing+created:\n        if len([r for r in final if uid(r)==row['uid'] and close(ice_vec0528(r.worldPos),row['world'])])!=1:\n            return {'show0310':True,'status':'REFS_PARTIAL','message':'Final stage reference readback mismatch','references':existing+created}\n    return {'show0310':True,'status':'APPLIED','references':existing+created}\nif operation in ('iceBlend0528','calBlend090'):\n    s=ice_screen0528(q)\n    if operation=='iceBlend0528':\n        transform=ice_validate_refs0530(s,st,q)\n    else:\n        if not ice_stage_parent0530(s,st):raise ValueError('Parented surface requires manual Blend')\n        transform={'worldVertices':[ice_vec0528(s.world.transform(v.pos)) for v in s.mesh.verts],\n                   'resolution':xy(s.resolution)}\n        if not transform['worldVertices']:raise ValueError('Mesh geometry unavailable')\n    referenceRows=[]\n    for point in q['points']:\n        matches=[r for r in ice_refs0528() if key(r)==point['name'].lower()]\n        if len(matches)!=1:raise ValueError('Missing or ambiguous reference point')\n        row=ice_ref_row0528(matches[0])\n        if row['parent']!=uid(s) or not ice_close0530(row['world'],point['world']):raise ValueError('Reference point parent or coordinates changed')\n        referenceRows.append(row)\n    plannedRefUids=set(r['uid'] for r in referenceRows)\n    group=[p for p in st.projectors if any(uid(t)==uid(s) for t in p.screens)]\n    requested=set(t['uid'] for t in q['jobs'])\n    if requested!=set(uid(p) for p in group):raise ValueError('Ice projector membership differs; no blend changes')\n    if any(len(list(p.screens))!=1 or not ice_stage_parent0530(p,st) or p.hasStackedProjectors() or p.isStackedProjector() for p in group):\n        raise ValueError('Mixed surfaces / stacked / parented projectors require manual blend')\n    byuid={uid(p):p for p in group}\n    old={uid(p):ice_cal0528(p) for p in group}\n    if any(r['snapshot'] or not r['auto'] or r['lineups']<max(4,r['required']) for r in old.values()):raise ValueError('Finish QuickCal on every projector and disable snapshot before applying blend')\n    if q['modeSource'] not in byuid:raise ValueError('Select a live projector explicitly set to Exclude')\n    mode=int(byuid[q['modeSource']].includeOrExclude)\n    if mode!=q['excludeMode']:raise ValueError('Exclude mode changed since audit')\n    allp=list(st.projectors)\n    if len(allp)>128:raise ValueError('Too many projectors for safe blend update')\n    jobs=[]\n    for t in q['jobs']:\n        i=t['uid'];inc=set(t['include'])\n        if len(inc)!=len(t['include']):raise ValueError('Duplicate blend neighbor')\n        wanted=set(t['pointUids'])\n        if not wanted or not wanted.issubset(plannedRefUids):raise ValueError('Unknown planned lineup')\n        actual=set(r['uid'] for r in old[i]['points'] if r.get('poses')==1 and len(r.get('pixel',[]))==2)\n        if not wanted.issubset(actual):raise ValueError('Planned QuickCal lineups incomplete')\n\n        if i in inc or not inc.issubset(requested) or len(inc)>11:raise ValueError('Invalid blend neighbor list or 12-projector limit')\n        for other in inc:\n            if i not in next(j['include'] for j in q['jobs'] if j['uid']==other):raise ValueError('Asymmetric blend neighbor list')\n        exclude=[p for p in allp if uid(p)!=i and uid(p) not in inc]\n        jobs.append((byuid[i],exclude))\n    planned=[{'uid':uid(p),'name':key(p),'exclude':[uid(x) for x in ex]} for p,ex in jobs]\n    import hashlib,json\n    def immutable_calibration(row):\n        return {k:row[k] for k in ('uid','path','resolution','lineups','auto','required','method','position','rotation','aim','throw','shift','screens','points','snapshot')}\n    frozen={i:immutable_calibration(r) for i,r in old.items()}\n    meshVertices=[ice_vec0528(v.pos)+xy(v.texCoord) for v in s.mesh.verts]\n    proof={'identity':identity,'surface':uid(s),'transform':transform,'meshVertices':meshVertices,'references':sorted(referenceRows,key=lambda r:r['uid']),'projectors':sorted([(uid(p),path(p)) for p in allp]),'calibration':frozen,'oldBlend':sorted([(r['uid'],r['blend'],r['blendMode'],r['blendList']) for r in old.values()]),'plan':planned}\n    digest=hashlib.sha256(json.dumps(proof,sort_keys=True,separators=(',',':'),ensure_ascii=True,allow_nan=False).encode('ascii')).hexdigest()\n    if q['preview']:return {'show0310':True,'status':'BLEND_PREVIEW','mode':mode,'before':list(old.values()),'planned':planned,'digest':digest,'verifiedReferences':len(referenceRows)}\n    if q['expectedDigest']!=digest:raise ValueError('Geometry, lineups, neighbors or Blend changed since preview; no write')\n\n    if q['expected']!=[{'uid':r['uid'],'blend':r['blend'],'blendMode':r['blendMode'],'blendList':r['blendList']} for r in old.values()]:raise ValueError('Blend changed since preview; no write')\n    touched=[]\n    def verify(p,mode,ex,enabled):\n        return int(p.includeOrExclude)==mode and set(uid(x) for x in p.dseExclude)==set(uid(x) for x in ex) and int(p.autoSoftEdge)==enabled\n    try:\n        for p,ex in jobs:\n            original=(p,int(p.includeOrExclude),list(p.dseExclude),int(p.autoSoftEdge));touched.append(original)\n            if verify(p,mode,ex,1):continue\n            markDirty(p);p.includeOrExclude=mode;p.dseExclude=ex;p.autoSoftEdge=1\n            if not verify(p,mode,ex,1):raise ValueError('Dynamic Blend readback mismatch: '+key(p))\n            save(p)\n        if any(not verify(p,mode,ex,1) for p,ex in jobs):raise ValueError('Final blend readback mismatch')\n        if any(immutable_calibration(ice_cal0528(p))!=frozen[uid(p)] for p in group):raise ValueError('Calibration changed during Blend; stop and restore Blend settings')\n\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n        errors=[]\n        for p,oldmode,ex,enabled in reversed(touched):\n            try:\n                p.includeOrExclude=oldmode;p.dseExclude=ex;p.autoSoftEdge=enabled;save(p)\n                if not verify(p,oldmode,ex,enabled):raise ValueError('Rollback readback mismatch')\n            except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as rb:errors.append(key(p)+': '+str(rb))\n        try:\n            if any(immutable_calibration(ice_cal0528(p))!=frozen[uid(p)] for p in group):errors.append('Calibration changed; manual inspection required')\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as rb:errors.append(str(rb))\n        return {'show0310':True,'status':'BLEND_ROLLBACK_FAILED' if errors else 'BLEND_RESTORED','message':str(e),'rollback':errors}\n    return {'show0310':True,'status':'APPLIED','mode':mode,'planned':planned,'after':[ice_cal0528(p) for p in group],'note':'Designer recalculates Dynamic Blend; visual check required'}\n\nif operation=='projectorAudit051':\n    rows=[]\n    for p in st.projectors:\n        try:\n            def v3(v):return [float(v.x),float(v.y),float(v.z)]\n            rows.append({'name':key(p),'uid':uid(p),'path':path(p),'position':v3(p.configPosition),'rotation':v3(p.configRotation),'aim':v3(p.configLookAt),'throw':float(p.configThrowRatio),'shift':xy(p.configLensShift),'resolution':xy(p.resolution),'screens':[path(x) for x in p.screens],'calibrationProtected':ice_cal_locked0528(p)})\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:rows.append({'name':key(p),'error':str(e)})\n    return {'show0310':True,'status':'OK','identity':identity,'projectors':rows}\nif operation=='projectorCreate0516':\n    import math\n    steps=[]\n    phase='preflight'\n    obj=None\n    def xyz(v):return [float(v.x),float(v.y),float(v.z)]\n    def snap0516(p):\n        return {'path':path(p),'uid':uid(p),'position':xyz(p.configPosition),'aim':xyz(p.configLookAt),'rotation':xyz(p.configRotation),'throw':float(p.configThrowRatio),'shift':xy(p.configLensShift),'resolution':xy(p.resolution),'screens':[path(s) for s in p.screens]}\n    def direction0516(a,b):\n        d=[x-y for x,y in zip(a,b)];n=math.sqrt(sum(x*x for x in d))\n        if n<.000001:raise ValueError('Aim equals position')\n        return [v/n for v in d]\n    def targetpaths0516(xs):return sorted(path(x).lower() for x in xs)\n    try:\n        # Use the actual Stage paths returned by the probe, not reconstructed names.\n        desired=[]\n        for target_path in q['targets']:\n            matches=[s for s in st.displays if isinstance(s,Screen2) and path(s).lower()==target_path.lower()]\n            if len(matches)!=1:raise ValueError('Target missing/ambiguous: '+target_path)\n            desired.append(matches[0])\n        if any(path(p).lower() in (q['path'].lower(),q['legacy'].lower()) for p in resourceManager.allResources(d3.Projector)) or resourceManager.exists(q['path']) or resourceManager.exists(q['legacy']):\n            raise ValueError('Existing projector resource; preserved, inspect Stage before retry')\n        direction=direction0516(q['aim'],q['pos'])\n        steps.append(phase)\n        phase='loadOrCreate'\n        obj=resourceManager.loadOrCreate(q['path'],d3.Projector)\n        steps.append(phase)\n        phase='resolution'\n        obj.resolution=Vec2(*q['px'])\n        steps.append(phase)\n        phase='position'\n        obj.configPosition=Vec(*q['pos'])\n        steps.append(phase)\n        phase='aim'\n        obj.configLookAt=Vec(*q['aim'])\n        steps.append(phase)\n        phase='throw'\n        obj.configThrowRatio=q['throw']\n        steps.append(phase)\n        phase='lensShift'\n        obj.configLensShift=Vec2(*q['shift'])\n        steps.append(phase)\n        phase='roll'\n        r=obj.configRotation\n        if abs((float(r.z)-q['roll']+180)%360-180)>.001:\n            obj.configRotation=Vec(r.x,r.y,q['roll'])\n        steps.append(phase)\n        phase='bindTargets'\n        for s in desired:\n            if path(s).lower() not in targetpaths0516(obj.screens):obj.addScreen(s)\n        steps.append(phase)\n        phase='verifyOptics'\n        a=snap0516(obj)\n        if not (near(a['position'],q['pos']) and near(direction0516(a['aim'],a['position']),direction) and near(a['resolution'],q['px']) and near(a['shift'],q['shift']) and abs(a['throw']-q['throw'])<.0001 and abs((a['rotation'][2]-q['roll']+180)%360-180)<.001 and targetpaths0516(obj.screens)==targetpaths0516(desired)):\n            raise ValueError('Projector readback differs from requested parameters')\n        steps.append(phase)\n        phase='appendStage'\n        if not any(path(p).lower()==q['path'].lower() for p in st.projectors):st.projectors.append(obj)\n        steps.append(phase)\n        phase='save'\n        obj.saveOnDelete();st.saveOnDelete()\n        steps.append(phase)\n        phase='verifyStage'\n        if len([p for p in st.projectors if path(p).lower()==q['path'].lower()])!=1:raise ValueError('Projector not present once in Stage')\n        steps.append(phase)\n        return {'show0310':True,'status':'CREATED','name':q['name'],'steps':steps,'readback':snap0516(obj)}\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n        actual=None\n        if obj is not None:\n            try:actual=snap0516(obj)\n            except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError):pass\n        return {'show0310':True,'status':'PROJECTOR_CREATE_ERROR','name':q['name'],'phase':phase,'steps':steps,'message':str(e),'errorType':type(e).__name__,'requested':q,'readback':actual,'resourceMayExist':obj is not None}\nif operation=='projector051':\n    import math\n    def xyz(v):return [float(v.x),float(v.y),float(v.z)]\n    def snap(p):\n        return {'position':xyz(p.configPosition),'aim':xyz(p.configLookAt),'rotation':xyz(p.configRotation),'throw':float(p.configThrowRatio),'shift':xy(p.configLensShift),'resolution':xy(p.resolution),'screens':[path(x) for x in p.screens]}\n    matches=[p for p in st.projectors if path(p)==q['path'] and uid(p)==q['uid']]\n    if len(matches)!=1:raise ValueError('Projector identity changed')\n    p=matches[0]\n    if ice_cal_locked0528(p):return {'show0310':True,'status':'CALIBRATION_PROTECTED','message':'Existing QuickCal lineups or unknown calibration state; preserved'}\n    old=snap(p)\n    for k in ('position','aim','rotation','shift','resolution'):\n        if not near(old[k],q['old'][k]):raise ValueError('Projector '+k+' changed since audit; no update')\n    if abs(old['throw']-q['old']['throw'])>.0001 or old['screens']!=q['old']['screens']:raise ValueError('Projector optics/targets changed; no update')\n    if not near(old['resolution'],q['resolution']):raise ValueError('Raster differs; not modified')\n    if not ice_stage_parent0530(p,st) or (getattr(p,'parent',None) and path(p.parent)!=path(st)) or p.hasStackedProjectors() or p.isStackedProjector():raise ValueError('Parented/stacked projector; manual calibration only')\n    def angle_delta(a,b):return abs((a-b+180)%360-180)\n    def aim_dir(a,b):\n        d=[x-y for x,y in zip(a,b)];n=math.sqrt(sum(x*x for x in d))\n        if n<.000001:raise ValueError('Invalid aim')\n        return [x/n for x in d]\n    desired=q['desired']\n    direction=aim_dir(desired['aim'],desired['position'])\n    def matches_target(a):\n        return near(a['position'],desired['position']) and near(aim_dir(a['aim'],a['position']),direction) and abs(a['throw']-desired['throw'])<.0001 and near(a['shift'],desired['shift']) and angle_delta(a['rotation'][2],desired['roll'])<.001 and a['screens']==old['screens'] and near(a['resolution'],old['resolution'])\n    if matches_target(old):return {'show0310':True,'status':'EXISTING','path':path(p),'before':old,'after':old}\n    try:\n        markDirty(p)\n        if not near(old['position'],desired['position']) or not near(aim_dir(old['aim'],old['position']),direction):\n            p.configPosition=Vec(*desired['position']);p.configLookAt=Vec(*desired['aim'])\n        if abs(float(p.configThrowRatio)-desired['throw'])>=.0001:p.configThrowRatio=desired['throw']\n        if not near(xy(p.configLensShift),desired['shift']):p.configLensShift=Vec2(*desired['shift'])\n        rot=xyz(p.configRotation)\n        if angle_delta(rot[2],desired['roll'])>.001:p.configRotation=Vec(rot[0],rot[1],desired['roll'])\n        actual=snap(p)\n        if not matches_target(actual):raise ValueError('Calibration readback mismatch; roll convention or aim changed')\n        save(p)\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n        try:\n            p.configPosition=Vec(*old['position']);p.configLookAt=Vec(*old['aim']);p.configRotation=Vec(*old['rotation']);p.configThrowRatio=old['throw'];p.configLensShift=Vec2(*old['shift'])\n            restored=snap(p)\n            if not all(near(restored[k],old[k]) for k in ('position','rotation','shift','resolution')) or not near(aim_dir(restored['aim'],restored['position']),aim_dir(old['aim'],old['position'])) or abs(restored['throw']-old['throw'])>.0001 or restored['screens']!=old['screens']:raise ValueError('Rollback readback mismatch')\n            save(p)\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as rollback:\n            return {'show0310':True,'status':'CALIBRATION_ROLLBACK_FAILED','path':path(p),'message':str(e),'rollback':str(rollback),'before':old}\n        return {'show0310':True,'status':'CALIBRATION_RESTORED','path':path(p),'message':str(e),'before':old,'after':restored}\n    return {'show0310':True,'status':'APPLIED','path':path(p),'before':old,'after':actual}\n\nif operation=='inventory050':\n    tracks=[]\n    for t in resourceManager.allResources(Track):\n        tracks.append({'name':key(t),'path':path(t),'uid':uid(t),'length':float(t.lengthInBeats),'seconds':float(t.lengthInSec)})\n    return {'show0310':True,'status':'OK','identity':identity,'tracks':tracks}\n\nif operation=='inventory058':\n    def feed058_info(f):\n        if f is None:return None\n        return {'uid':uid(f),'path':path(f),'heads':[{'head':i,'resolution':[int(x) for x in xy(c.resolution)],'name':fs_text(c.name)} for i,c in enumerate(f.headConfigs)],'rects':[feed_info(r) for r in f.feedRects]}\n    machines=[]\n    for m in resourceManager.allResources(d3.Machine):\n        try:machines.append({'uid':uid(m),'name':fs_text(m.hostname or m.name),'path':path(m),'role':str(m.role),'feed':feed058_info(m.feed),'physical':physical_devices090(m,m.feed)})\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:machines.append({'uid':uid(m),'name':key(m),'error':str(e)})\n    return {'show0310':True,'status':'OK','identity':identity,'activeFeed':feed058_info(state.feed),'machines':machines}\nif operation=='projectorTargets058':\n    a=[p for p in st.projectors if path(p).lower()==q['path'].lower() and uid(p)==q['uid']]\n    if len(a)!=1:raise ValueError('Projector identity changed')\n    p=a[0]\n    if ice_cal_locked0528(p):return {'show0310':True,'status':'CALIBRATION_PROTECTED','message':'Existing QuickCal lineups or unknown calibration state; targets preserved'}\n    if not ice_stage_parent0530(p,st) or (getattr(p,'parent',None) and path(p.parent)!=path(st)) or p.hasStackedProjectors() or p.isStackedProjector():raise ValueError('Parented/stacked projector; manual binding only')\n    before=list(p.screens);old=[path(x) for x in before]\n    if sorted(x.lower() for x in old)!=sorted(x.lower() for x in q['old']):raise ValueError('Projector targets changed since audit')\n    desired=[]\n    for target_path in q['desired']:\n        a=[s for s in st.displays if isinstance(s,Screen2) and path(s).lower()==target_path.lower()]\n        if len(a)!=1:raise ValueError('Target missing/ambiguous: '+target_path)\n        desired.append(a[0])\n    def paths058(xs):return sorted(path(x).lower() for x in xs)\n    if paths058(before)==paths058(desired):return {'show0310':True,'status':'EXISTING','before':old,'after':old}\n    def assign058(xs):\n        for s in xs:\n            if path(s).lower() not in paths058(p.screens):p.addScreen(s)\n        for s in list(p.screens):\n            if path(s).lower() not in paths058(xs):p.removeScreen(s)\n        if paths058(p.screens)!=paths058(xs):raise ValueError('Projector target readback mismatch')\n    def optics058(p):\n        def xyz(v):return [float(v.x),float(v.y),float(v.z)]\n        return {'position':xyz(p.configPosition),'rotation':xyz(p.configRotation),'aim':xyz(p.configLookAt),'throw':[float(p.configThrowRatio)],'shift':xy(p.configLensShift),'resolution':xy(p.resolution)}\n    original=optics058(p)\n    try:\n        markDirty(p);assign058(desired)\n        if not all(near(original[k],optics058(p)[k]) for k in original):raise ValueError('Projector optics changed during target binding')\n        save(p)\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n        try:\n            assign058(before);save(p)\n            if not all(near(original[k],optics058(p)[k]) for k in original):raise ValueError('Optics differ after rollback')\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as rb:return {'show0310':True,'status':'TARGET_ROLLBACK_FAILED','message':str(e),'rollback':str(rb),'before':old,'after':[path(x) for x in p.screens]}\n        return {'show0310':True,'status':'TARGET_RESTORED','message':str(e),'before':old,'after':[path(x) for x in p.screens]}\n    return {'show0310':True,'status':'APPLIED','before':old,'after':[path(x) for x in p.screens],'opticsUnchanged':True}\nif operation in ('feed050','feed058','feedUndo0534'):\n    f=state.feed\n    if operation in ('feed058','feedUndo0534') and q.get('machineUid'):\n        mm=[m for m in resourceManager.allResources(d3.Machine) if uid(m)==q['machineUid']]\n        if len(mm)!=1:raise ValueError('Machine identity changed')\n        f=mm[0].feed\n    if f is None or uid(f)!=q['feedUid']:raise ValueError('Feed identity changed')\n    if operation in ('feed058','feedUndo0534') and path(f).lower()!=q['feedPath'].lower():raise ValueError('Feed path changed')\n    if any(path(m.feed_scene)==path(f) for m in resourceManager.allResources(FeedProjection) if m.feed_scene):\n        raise ValueError('Active Feed is used by Content Mapping; no changes')\n    configs=list(f.headConfigs)\n    devices=physical_devices090(mm[0],f) if q.get('machineUid') else dict(status='unknown',outputs=[])\n    if q.get('deviceCheck') and devices['status'] not in ('confirmed','manual'):\n        raise ValueError('Cannot confirm physical outputs: '+devices['status'])\n    if operation=='feed050' or not q.get('machineUid') or q.get('createHeads'):\n        raise ValueError('Physical Feeds require an existing Machine and heads')\n    if len([m for m in resourceManager.allResources(d3.Machine) if getattr(m,'feed',None) and uid(m.feed)==uid(f)])!=1:\n        raise ValueError('Ambiguous Machine Feed Scene')\n    def snap534():\n        items=[]\n        for r in f.feedRects:\n            item=feed_info(r)\n            item.update(id=uid(r),sourceUid=uid(r.referenceDisplay) if r.referenceDisplay else '',locked=bool(r.lock_sizes),mask=path(r.mask) if getattr(r,'mask',None) else '')\n            items.append(item)\n        if len(set(x['id'] for x in items))!=len(items):raise ValueError('Ambiguous FeedRect UID')\n        return dict(heads=[[fs_text(c.name),[int(x) for x in xy(c.resolution)]] for c in f.headConfigs],rects=items)\n    baseline=snap534()\n    def protected534(h):\n        if h<=0 or h>=len(configs):return True\n        if q.get('deviceCheck') and h not in [o['head'] for o in devices['outputs']]:return True\n        label=fs_text(configs[h].name).lower()\n        return any(word in label for word in ('gui','desktop','operator','control monitor','internal display','built-in','laptop',u'\\u0443\\u043f\\u0440\\u0430\\u0432\\u043b\\u0435\\u043d',u'\\u0432\\u0441\\u0442\\u0440\\u043e\\u0435\\u043d\\u043d'))\n\n    if operation=='feedUndo0534':\n        prev=q['prior']\n        if baseline!=q['expected'] or prev['heads']!=baseline['heads']:raise ValueError('Feed Scene changed; rollback blocked')\n        original={x['id']:x for x in prev['rects']}\n        if not set(original).issubset(set(x['id'] for x in baseline['rects'])):raise ValueError('Missing FeedRect')\n        jobs=[]\n        for r,x in zip(list(f.feedRects),baseline['rects']):\n            y=original.get(x['id'])\n            if x==y:continue\n            if protected534(x['head']) or x['mask'] or (y and (protected534(y['head']) or dict(x,head=y['head'],rect=y['rect'],rotation=y['rotation'])!=y)):\n                raise ValueError('Unsafe rollback')\n            jobs.append((r,y))\n        if q['preview']:return dict(show0310=True,status='UNDO_READY',count=len(jobs))\n        markDirty(f)\n        for r,y in reversed(jobs):\n            if y is None:f.remove(r)\n            else:\n                markDirty(r);r.lock_sizes=False;r.head=y['head'];r.rotationIndex=y['rotation'];r.rect=Rect(*y['rect']);r.lock_sizes=y['locked']\n        save(f)\n        if snap534()!=prev:raise ValueError('Rollback readback mismatch')\n        return dict(show0310=True,status='RESTORED')\n    if not q.get('preview'):\n        if not q.get('externalVerified') or len(configs)<2 or baseline['heads']!=q['verifiedHeads']:\n            raise ValueError('Physical output inventory changed or unknown')\n        if any(t['head']<=0 or t['head']>=len(configs) for t in q['tiles']):raise ValueError('GUI or unknown head')\n    W,H=q['headResolution']\n    head_sizes={a['head']:a.get('headSize',[W,H]) for a in q['tiles']}\n    existing=list(f.feedRects)\n    rows=[feed_info(r) for r in existing]\n    jobs=[]; claimed=set()\n    for a in q['tiles']:\n        o=resolve(a['name'])\n        if not near(xy(o.resolution),a['full']) or not getattr(o,'canBeFeedRectSource',True):raise ValueError('Invalid Feed source '+a['name'])\n        h=a['head'];src=a['src'];dst=a['dst']\n        if q['units']=='normalized':src=[src[i]/float(a['full'][i%2]) for i in range(4)]\n        if h<len(configs) and not near(xy(configs[h].resolution),head_sizes[h]):raise ValueError('Head '+str(h)+' raster differs; configure in Designer')\n        if h>=len(configs) and not q['createHeads']:raise ValueError('Configure missing head '+str(h))\n        if any(path(other[1])==path(o) and near(other[2],src) for other in jobs):\n            raise ValueError('Duplicate planned source tile')\n        same=[i for i,b in enumerate(rows) if b['source']==path(o) and near(b['src'],src)]\n        if len(same)>1:raise ValueError('Ambiguous existing Feed rectangle '+a['name'])\n        i=same[0] if same else None\n        if i is not None:\n            if i in claimed:raise ValueError('Duplicate source tile')\n            claimed.add(i)\n            old=rows[i]\n            if protected534(old['head']):raise ValueError('GUI rectangle protected')\n            if old['head']!=h or old['rotation']!=a.get('rotation',0) or not near(old['rect'],dst):\n                old_size=old['rect'][2:][::-1] if old['rotation']%2 else old['rect'][2:]\n                if not q['sync'] or not near(old_size,a['src'][2:]):raise ValueError('Existing rectangle differs; enable Sync or inspect manually')\n                if getattr(existing[i],'mask',None):raise ValueError('Masked Feed rectangle; no automatic move')\n        jobs.append((a,o,src,dst,i))\n    sources=set(path(o) for a,o,src,dst,i in jobs)\n    if any(k not in claimed and b['source'] in sources for k,b in enumerate(rows)):\n        raise ValueError('Existing source crop differs or is duplicated; no automatic deletion')\n    for j,(a,o,src,dst,i) in enumerate(jobs):\n        h=a['head']\n        if any(other[0]['head']==h and overlaps(other[3],dst) for other in jobs[:j]):raise ValueError('Overlapping planned output rectangles')\n        if any(k not in claimed and b['head']==h and overlaps(b['rect'],dst) for k,b in enumerate(rows)):raise ValueError('Unrelated existing rectangle overlaps output')\n    # Fail before any write if missing configs would require filling a gap with an unknown raster.\n    if operation=='feed058':\n        missing=sorted(h for h in head_sizes if h>=len(configs))\n        if missing and missing!=list(range(len(configs),max(missing)+1)):raise ValueError('Missing head gap: configure preceding heads manually')\n        affected=set(head_sizes)\n        affected.update(rows[i]['head'] for a,o,src,dst,i in jobs if i is not None)\n        if any(protected534(h) for h in affected):raise ValueError('GUI or unknown head')\n        if not q.get('preview') and sorted(affected)!=q['externalHeads']:raise ValueError('Unverified external head')\n        diff=[]\n        for a,o,src,dst,i in jobs:\n            old=rows[i] if i is not None else None\n            action='create' if old is None else ('unchanged' if old['head']==a['head'] and old['rotation']==a.get('rotation',0) and near(old['rect'],dst) else 'update')\n            diff.append({'source':a['name'],'action':action,'head':a['head'],'dst':dst,'before':old})\n        stamp=hashlib.sha256(json.dumps([identity,q['machineUid'],uid(f),baseline,devices if q.get('deviceCheck') else {},rows,diff,missing,q['tiles'],q['units'],[uid(o) for a,o,src,dst,i in jobs]],sort_keys=True).encode('utf-8')).hexdigest()\n        if not q.get('preview') and q.get('previewStamp')!=stamp:raise ValueError('Feed changed since preview')\n        if q.get('preview'):return {'show0310':True,'status':'FEED_PREVIEW','baseline':baseline,'diff':diff,'stamp':stamp,'feedUid':uid(f),'feedPath':path(f),'heads':head_sizes,'rectCount':len(jobs),'missingHeads':missing,'hardwareApplied':False}\n    if q.get('deviceCheck') and physical_devices090(mm[0],f)!=devices:raise ValueError('Physical output changed')\n    before=set(uid(r) for r in existing);changed=[];created=[];headCreated=[];initialHeadCount=len(configs)\n    try:\n        markDirty(f)\n        for h in sorted(set(a['head'] for a,o,src,dst,i in jobs)):\n            if h>=len(list(f.headConfigs)):\n                raise ValueError('Automatic head creation disabled')\n            cfg=list(f.headConfigs)\n            if h>=len(cfg) or not near(xy(cfg[h].resolution),head_sizes[h]):raise ValueError('Head config readback mismatch')\n        for a,o,src,dst,i in jobs:\n            h=a['head']\n            if i is not None:\n                old=rows[i];r=existing[i]\n                if old['head']==h and old['rotation']==a.get('rotation',0) and near(old['rect'],dst):continue\n                lock=r.lock_sizes;changed.append((r,old,lock))\n                markDirty(r);r.lock_sizes=False;r.head=h;r.rotationIndex=a.get('rotation',0);r.rect=Rect(*dst);r.screenRect=Rect(*src);r.lock_sizes=lock\n            else:\n                r=add_rect(f);created.append(uid(r));markDirty(r);r.referenceDisplay=o;r.head=h;r.lock_sizes=False;r.rotationIndex=a.get('rotation',0);r.rect=Rect(*dst);r.screenRect=Rect(*src)\n            actual=feed_info(r)\n            if actual['source']!=path(o) or actual['head']!=h or actual['rotation']!=a.get('rotation',0) or not near(actual['src'],src) or not near(actual['rect'],dst):raise ValueError('Feed readback mismatch')\n        save(f)\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n        for r in list(f.feedRects):\n            if uid(r) in created:f.remove(r)\n        for r,old,lock in reversed(changed):\n            r.lock_sizes=False;r.head=old['head'];r.rotationIndex=old['rotation'];r.rect=Rect(*old['rect']);r.screenRect=Rect(*old['src']);r.lock_sizes=lock\n        save(f)\n        return {'show0310':True,'status':'FEED_PARTIAL','operation':'physicalFeed','message':str(e),'headConfigsCreated':headCreated,'hardwareApplied':False}\n    return {'show0310':True,'status':'APPLIED','after534':snap534(),'operation':'physicalFeed','created':len(created),'updated':len(changed),'reused':len(jobs)-len(created)-len(changed),'headConfigsCreated':headCreated,'hardwareApplied':False}\n\ndef layer_uid057(layer):\n    value=uid(layer)\n    if not value or not str(value).isdigit() or str(value)=='0': raise ValueError('Layer UID unavailable')\n    return str(value)\ndef snapshot057(layer,video,mapping):\n    return {'uid':layer_uid057(layer),'name':fs_text(layer.name),'start':float(layer.tStart),'length':float(layer.tLength),'media':path(video),'mapping':path(mapping)}\ndef near057(a,b): return abs(float(a)-float(b))<=0.0001\ndef same057(a,b):\n    return a['uid']==b['uid'] and near057(a['start'],b['start']) and near057(a['length'],b['length']) and a['media']==b['media'] and a['mapping']==b['mapping']\ndef layer_conflict057(message, **extra):\n    r={'show0310':True,'status':'LAYER_CONFLICT','layer':q['layerName'],'message':message};r.update(extra);return r\nif operation in ('mapping2','timeline2'):\n    if operation=='timeline2':\n        if q.get('trackPath'):\n            matches=[t for t in resourceManager.allResources(Track) if path(t)==q['trackPath'] and uid(t)==q['trackUid']]\n            if len(matches)!=1: raise ValueError('Target Track changed or missing')\n            t=matches[0]\n        else:\n            t=guisystem.track\n            if uid(t)!=q['trackUid']: raise ValueError('Active Track changed')\n        clips=[c for c in resourceManager.allResources(VideoClip) if path(c)==q['mediaPath']]\n        if len(clips)!=1: raise ValueError('Media not uniquely loaded')\n        start=float(t.timeToBeat(q['start'])); end=float(t.timeToBeat(q['start']+q['duration']))\n        if end<=start or end>float(t.lengthInBeats)+0.0001: raise ValueError('Clip outside Track; extend Track')\n        # D3PB timeline hotfix: Unicode names and conservative multi-target reuse.\n        wanted=fs_text(q['layerName']).lower()\n        existing=[l for l in t.layers if fs_text(l.name).lower()==wanted]\n        if len(existing)>1:\n            return {'show0310':True,'status':'LAYER_CONFLICT','layer':q['layerName'],'message':'Multiple layers have this name; no changes'}\n        expected_uid=q.get('layerUid','')\n        if expected_uid:\n            bound=[l for l in t.layers if layer_uid057(l)==expected_uid]\n            if len(bound)>1: return layer_conflict057('Previously linked Layer UID ambiguous; no changes')\n            if bound:\n                if existing and layer_uid057(existing[0])!=expected_uid: return layer_conflict057('Layer name belongs to a different UID; no changes')\n                if q.get('recoveryExpected'): return layer_conflict057('Original Layer UID returned after preview; retry safely')\n                if q.get('recoveryCheck'): return {'show0310':True,'status':'BINDING_OK','layer':q['layerName']}\n                existing=bound\n            else:\n                baseline=q.get('baseline')\n                if not baseline or not (q.get('recoveryCheck') or q.get('recoveryExpected')):\n                    return layer_conflict057('Previously linked Layer UID missing; recovery approval required')\n                screen=resolve(q['name'])\n                screen_path=path(screen)\n                claimed=q.get('claimedUids',[])\n                candidates=[]\n                # Fail closed on any unclaimed layer that may already represent this target.\n                for candidate in t.layers:\n                    cid=layer_uid057(candidate)\n                    named=fs_text(candidate.name).lower()==wanted\n                    if cid in claimed:\n                        if named:return layer_conflict057('Layer name is reserved for another clip')\n                        continue\n                    seq=candidate.findSequence('mapping')\n                    match=False\n                    if seq is not None:\n                        for k in range(seq.sequence.nKeys()):\n                            cm=seq.sequence.key(k).r\n                            if isinstance(cm,FeedProjection) and screen_path in [path(x) for x in cm.screens]:\n                                match=True\n                    if named or match:candidates.append(candidate)\n                if len(candidates)>1:return layer_conflict057('Multiple possible recovery layers; no changes')\n                action='create'\n                recovered=None\n                if candidates:\n                    candidate=candidates[0]\n                    if fs_text(candidate.name).lower()!=wanted:return layer_conflict057('Unclaimed layer already uses this screen; inspect manually')\n                    cv=candidate.findSequence('video');cm=candidate.findSequence('mapping')\n                    if cv is None or cm is None or cv.sequence.nKeys()!=1 or cm.sequence.nKeys()!=1:return layer_conflict057('Recovery candidate has complex sequences')\n                    cs=float(candidate.tStart)\n                    video=cv.sequence.evalResource(cs);mapping=cm.sequence.evalResource(cs)\n                    if not video or not isinstance(mapping,FeedProjection) or [path(x) for x in mapping.screens]!=[screen_path] or not path(mapping).startswith(('objects/feedprojection/d3pb_','objects/feedprojection/mapping_')):\n                        return layer_conflict057('Recovery candidate has different media or mapping target')\n                    recovered=snapshot057(candidate,video,mapping)\n                    old=dict(baseline);old['uid']=recovered['uid']\n                    if not same057(recovered,old):return layer_conflict057('Recovery candidate differs from saved baseline; preserved',before=recovered,baseline=baseline)\n                    action=recovered['uid']\n                if q.get('recoveryCheck'):\n                    return {'show0310':True,'status':'RECOVERY_PREVIEW','layer':q['layerName'],'oldUid':expected_uid,'recoveryExpected':action,'before':recovered}\n                if q.get('recoveryExpected')!=action:return layer_conflict057('Recovery candidates changed after confirmation; retry')\n                if recovered:\n                    existing=candidates\n                    expected_uid=recovered['uid']\n                    q['baseline']=recovered\n                else:\n                    existing=[]\n                    # Keep the old expected_uid nonempty to bypass legacy heuristic reuse.\n                    # Creation is allowed only after the confirmed, rechecked absence.\n                    q['baseline']=None\n        if u'\\u00b7' in wanted and not expected_uid:\n            screen=resolve(q['name'])\n            same_target=[]\n            for candidate in t.layers:\n                if abs(float(candidate.tStart)-start)>0.0001 or abs(float(candidate.tLength)-(end-start))>0.0001: continue\n                seq=candidate.findSequence('mapping')\n                if seq is None: continue\n                cm=seq.sequence.evalResource(start)\n                if not isinstance(cm,FeedProjection) or [path(x) for x in cm.screens]!=[path(screen)]: continue\n                if not path(cm).startswith(('objects/feedprojection/d3pb_','objects/feedprojection/mapping_')): continue\n                same_target.append(candidate)\n            if len(same_target)>1:\n                return {'show0310':True,'status':'LAYER_CONFLICT','layer':q['layerName'],'message':'Several generated layers for this screen and time; no changes','candidates':[fs_text(x.name) for x in same_target]}\n            if not existing and same_target:\n                candidate=same_target[0]\n                cv=candidate.findSequence('video'); cm=candidate.findSequence('mapping')\n                if cv is None or cm is None or cv.sequence.nKeys()!=1 or cm.sequence.nKeys()!=1 or not cv.sequence.evalResource(start) or path(cv.sequence.evalResource(start))!=path(clips[0]):\n                    return {'show0310':True,'status':'LAYER_CONFLICT','layer':q['layerName'],'message':'Existing generated layer differs; no duplicate created','candidates':[fs_text(candidate.name)]}\n                existing=[candidate]\n            elif existing and same_target and fs_text(existing[0].name).lower()!=fs_text(same_target[0].name).lower():\n                return {'show0310':True,'status':'LAYER_CONFLICT','layer':q['layerName'],'message':'Name and target resolve to different layers; no changes'}\n        if not near(xy(clips[0].fileFrameSize),q['canvas']) or not str(clips[0].enabledVersion): raise ValueError('Media not ready or resolution differs')\n        layer=existing[0] if existing else None\n        before057=None; timing057=False\n        if layer:\n            if layer_uid057(layer) in q.get('claimedUids',[]): return layer_conflict057('Layer already assigned to another clip in this batch')\n            old_start=float(layer.tStart); old_length=float(layer.tLength)\n            timing057=not near057(old_start,start) or not near057(old_length,end-start)\n            v=layer.findSequence('video'); mpseq=layer.findSequence('mapping')\n            if v is None or mpseq is None or v.sequence.nKeys()!=1 or mpseq.sequence.nKeys()!=1:\n                return {'show0310':True,'status':'LAYER_CONFLICT','layer':q['layerName'],'message':'Existing layer has other keyframes; not modified'}\n            old_video=v.sequence.evalResource(old_start); old_map=mpseq.sequence.evalResource(old_start)\n            screen=resolve(q['name'])\n            if not isinstance(old_map,FeedProjection) or [path(x) for x in old_map.screens]!=[path(screen)] or not (path(old_map).startswith('objects/feedprojection/d3pb_') or path(old_map).startswith('objects/feedprojection/mapping_')):\n                return {'show0310':True,'status':'LAYER_CONFLICT','layer':q['layerName'],'message':'Existing mapping is not a matching generated feed; not modified'}\n            if not old_video:\n                return {'show0310':True,'status':'LAYER_CONFLICT','layer':q['layerName'],'message':'Existing media is empty; not modified'}\n            before057=snapshot057(layer,old_video,old_map)\n            baseline=q.get('baseline')\n            if baseline and not same057(before057,baseline):\n                return layer_conflict057('Linked layer changed in Designer since last sync; preserved',before=before057,baseline=baseline)\n            if q.get('timingExpected') and not same057(before057,q['timingExpected']): return layer_conflict057('Layer changed after timing preview; no changes',before=before057)\n            if timing057:\n                if not q.get('updateExisting') or not q.get('syncTiming'):\n                    return {'show0310':True,'status':'TIMING_CONFLICT','layer':q['layerName'],'message':'Existing layer timing differs; not modified','before':before057,'desired':{'start':start,'length':end-start}}\n                # Only simple, non-externally-controlled layers, all fields constant.\n                try:\n                    if layer.isExternallyControlled() or any(f.sequence.nKeys()!=1 for f in layer.fields):\n                        return layer_conflict057('Animated or externally controlled layer; timing preserved',before=before057)\n                except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n                    return layer_conflict057('Cannot verify all layer fields; timing preserved: '+str(e),before=before057)\n                if not q.get('timingExpected'):\n                    return {'show0310':True,'status':'TIMING_PREVIEW','layer':q['layerName'],'before':before057,'desired':{'start':start,'length':end-start}}\n        elif q.get('timingExpected'):\n            return layer_conflict057('Layer disappeared after timing preview; no new layer created')\n    m,rows,status=projection()\n    result={'show0310':True,'status':status,'mapping':path(m),'rectangles':rows,'canvas':xy(m.resolution)}\n    if operation=='mapping2': return result\n    if layer:\n        media_changed=path(old_video)!=path(clips[0]) or path(old_map)!=path(m)\n        if not timing057 and not media_changed:\n            result.update(status='EXISTING',layer=fs_text(layer.name),media=path(clips[0]),layerState=before057)\n            return result\n        if not q.get('updateExisting'):\n            return {'show0310':True,'status':'NAME_EXISTS','layer':q['layerName'],'message':'Existing layer preserved; enable update existing','before':before057}\n        markDirty(t);markDirty(layer)\n        try:\n            if timing057:\n                layer.tStart=start;layer.tLength=end-start\n            # Existing resource sequences are constant. Modify the existing key, not add another.\n            if media_changed:\n                v.sequence.key(0).r=clips[0];mpseq.sequence.key(0).r=m\n            if v.sequence.nKeys()!=1 or mpseq.sequence.nKeys()!=1 or path(v.sequence.evalResource(start))!=path(clips[0]) or path(mpseq.sequence.evalResource(start))!=path(m):\n                raise ValueError('Layer resource readback mismatch')\n            after057=snapshot057(layer,clips[0],m)\n            if not near057(after057['start'],start) or not near057(after057['length'],end-start) or after057['uid']!=before057['uid']: raise ValueError('Layer timing/UID readback mismatch')\n            save(t)\n        except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as e:\n            try:\n                if timing057: layer.tStart=old_start;layer.tLength=old_length\n                if media_changed: v.sequence.key(0).r=old_video;mpseq.sequence.key(0).r=old_map\n                restored=snapshot057(layer,v.sequence.evalResource(old_start),mpseq.sequence.evalResource(old_start))\n                if not same057(restored,before057) or v.sequence.nKeys()!=1 or mpseq.sequence.nKeys()!=1: raise ValueError('Rollback readback mismatch')\n                save(t)\n            except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError) as rollback:\n                return {'show0310':True,'status':'TIMELINE_ROLLBACK_FAILED','layer':q['layerName'],'message':str(e)+' / '+str(rollback),'before':before057}\n            return {'show0310':True,'status':'TIMELINE_RESTORED','layer':q['layerName'],'message':str(e),'before':before057}\n        result.update(status='UPDATED',layer=fs_text(layer.name),media=path(clips[0]),before=before057,layerState=after057,timingUpdated=timing057,mediaUpdated=media_changed)\n        return result\n    markDirty(t);layer=None\n    try:\n        layer=t.addNewLayer(VariableVideoModule,start,end-start,q['layerName'])\n        v=layer.findSequence('video');mp=layer.findSequence('mapping')\n        if v is None or mp is None: raise ValueError('Missing video/mapping sequence')\n        v.sequence.setResource(start,clips[0]);mp.sequence.setResource(start,m)\n        if abs(float(layer.tStart)-start)>0.0001 or abs(float(layer.tLength)-(end-start))>0.0001: raise ValueError('Layer timing mismatch')\n        if path(v.sequence.evalResource(start))!=path(clips[0]) or path(mp.sequence.evalResource(start))!=path(m): raise ValueError('Layer resource readback mismatch')\n        created057=snapshot057(layer,clips[0],m)\n        save(t)\n    except (Exception,ValueError,TypeError,RuntimeError,LookupError,AttributeError,ArithmeticError,IOError,NameError,AssertionError):\n        if layer is not None: t.removeLayer(layer)\n        raise\n    result.update(status='CREATED',layer=fs_text(layer.name),media=path(clips[0]),startBeat=start,lengthBeats=end-start,layerState=created057)\n    return result\nraise ValueError('Unsupported 0310 operation')\n"
def validate(d):
    op=d.get('op')
    identity=d.get('identity')
    if not isinstance(identity,list) or len(identity)!=3: raise ValueError('Refresh first')
    q={'op':op,'identity':[valid_text(x) for x in identity]}
    if op=='verifyRoot':
        root=valid_text(d['root'],2048)
        if not re.match(r'^[A-Za-z]:[\\/]',root) or not ntpath.isabs(root): raise ValueError('Full Windows project path required')
        q['root']=root
    elif op=='asset':
        root=valid_text(d['root'],2048)
        if not re.match(r'^[A-Za-z]:[\\/]',root) or not ntpath.isabs(root): raise ValueError('Full Windows project path required')
        folder=d['folder'];ext=d['ext'];sha=d['sha']
        if folder not in ('DxTexture','VideoFile') or ext not in ('.png','.jpg','.jpeg','.mp4','.mov','.webm') or (folder=='DxTexture' and ext!='.png'): raise ValueError('Unsupported file type')
        if not isinstance(sha,str) or not re.fullmatch('[a-f0-9]{64}',sha): raise ValueError('Invalid checksum')
        total=integer(d['total'],1,64*1024*1024);off=integer(d['offset'],0,total-1)
        data=valid_text(d['data'],360000);raw=base64.b64decode(data,validate=True)
        if not raw or len(raw)>256*1024 or off+len(raw)>total: raise ValueError('Invalid upload chunk')
        q.update(root=root,folder=folder,ext=ext,sha=sha,total=total,offset=off,data=data)
    elif op=='trackCreate051':
        q['trackName']=name(d['trackName'])
        if q['trackName'].endswith(('.', ' ')) or q['trackName'].lower().split('.')[0] in ('con','prn','aux','nul','com1','com2','com3','com4','com5','com6','com7','com8','com9','lpt1','lpt2','lpt3','lpt4','lpt5','lpt6','lpt7','lpt8','lpt9'):
            raise ValueError('Invalid Windows Track filename')
        q['seconds']=number(d['seconds'],.1,86400)
        q['root']=valid_text(d['root'],2048)
        if not ntpath.isabs(q['root']):raise ValueError('Project root required')
    elif op=='projectorCreate0516':
        import hashlib
        n=valid_text(d['name'],100)
        if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_. -]{0,99}',n) or n.endswith(('.', ' ')) or re.match(r'^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)',n,re.I):raise ValueError('Invalid projector filename')
        pid=d['projectId'];oid=d['objectId']
        if not all(isinstance(v,str) and re.fullmatch(r'[A-Za-z0-9_-]{1,120}',v) for v in (pid,oid)):raise ValueError('Invalid project/object ID')
        q.update(name=n,path='objects/projector/'+n.lower()+'.apx',legacy='objects/projector/d3pb_'+hashlib.sha256((pid+'\0'+oid).encode()).hexdigest()[:24]+'.apx')
        def v(xs,n,lo,hi):
            if not isinstance(xs,list) or len(xs)!=n:raise ValueError('Invalid projector vector')
            return [number(x,lo,hi) for x in xs]
        q.update(pos=v(d['pos'],3,-100000,100000),aim=v(d['aim'],3,-100000,100000),throw=number(d['throw'],.1,20),shift=[x/100 for x in v(d['shift'],2,-150,150)],roll=number(d['roll'],-360,360))
        if math.dist(q['pos'],q['aim'])<.000001:raise ValueError('Aim equals position')
        r=v(d['resolution'],2,1,1000000)
        if any(x!=int(x) for x in r):raise ValueError('Non-integer resolution')
        q['px']=[int(x) for x in r]
        a=d.get('targets')
        if not isinstance(a,list) or len(a)>100:raise ValueError('Invalid projector targets')
        q['targets']=[valid_text(x,512) for x in a]
        if len(set(x.lower() for x in q['targets']))!=len(a) or any(not re.fullmatch(r'objects/screen2/[^/\\\x00-\x1f]+\.apx',x,re.I) for x in q['targets']):raise ValueError('Invalid projector target path')
    elif op=='projector051':
        q['path']=valid_text(d['path']);q['uid']=valid_text(d['uid'])
        if not q['path'].startswith('objects/projector/'):raise ValueError('Invalid projector path')
        def v(vv,n,lo=-100000,hi=100000):
            if not isinstance(vv,list) or len(vv)!=n:raise ValueError('Invalid vector')
            return [number(x,lo,hi) for x in vv]
        old=d['old'];new=d['desired']
        q['old']={k:v(old[k],n) for k,n in (('position',3),('aim',3),('rotation',3),('shift',2),('resolution',2))}
        q['old']['throw']=number(old['throw'],.01,1000)
        if not isinstance(old['screens'],list) or len(old['screens'])>100:raise ValueError('Invalid target list')
        q['old']['screens']=[valid_text(x) for x in old['screens']]
        q['resolution']=v(d['resolution'],2,1,1000000)
        q['desired']={'position':v(new['position'],3),'aim':v(new['aim'],3),'throw':number(new['throw'],.1,20),'shift':v(new['shift'],2,-1.5,1.5),'roll':number(new['roll'],-360,360)}
        if math.dist(q['desired']['position'],q['desired']['aim'])<.000001:raise ValueError('Aim equals position')

    elif op=='iceAudit0528':
        pass
    elif op in ('iceRefs0528','iceBlend0528','icePose0531','calBlend090'):
        q['surfaceUid']=valid_text(d['surfaceUid'],120)
        q['surfacePath']=valid_text(d['surfacePath'],512)
        if not re.fullmatch(r'objects/screen2/[^/\\\x00-\x1f]+\.apx',q['surfacePath'],re.I):raise ValueError('Invalid ice surface path')
        q['preview']=d.get('preview') is True
        def v(xs,n,lo=-100000,hi=100000):
            if not isinstance(xs,list) or len(xs)!=n:raise ValueError('Invalid vector')
            return [number(x,lo,hi) for x in xs]
        if op in ('iceRefs0528','iceBlend0528','icePose0531'):
            q['position']=v(d['position'],3);q['rotation']=v(d['rotation'],3)
            q['resolution']=v(d['resolution'],2,1,1000000)
            a=d['points']
            if not isinstance(a,list) or not 1<=len(a)<=300:raise ValueError('Invalid reference point count')
            q['points']=[]
            for t in a:
                n=valid_text(t['name'],100)
                if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,80}_P[0-9]{3,4}',n,re.I):raise ValueError('Invalid reference point name')
                local=v(t['local'],3);world=v(t['world'],3)
                if abs(local[2])>.000001:raise ValueError('Reference point is not on local ice plane')
                q['points'].append({'name':n,'local':local,'world':world})
            if len(set(t['name'].lower() for t in q['points']))!=len(q['points']):raise ValueError('Duplicate reference point name')
        if op=='calBlend090':
            rows=d.get('points')
            if not isinstance(rows,list) or not 1<=len(rows)<=128:raise ValueError('Invalid general calibration point count')
            q['points']=[]
            for row in rows:
                n=valid_text(row['name'],100)
                if not re.fullmatch(r'd3pbq_[0-9a-f]{24}',n):raise ValueError('Invalid general reference point name')
                q['points'].append({'name':n,'world':v(row['world'],3)})
            if len({r['name'] for r in q['points']})!=len(q['points']):raise ValueError('Duplicate reference point name')
        if op in ('iceBlend0528','calBlend090'):
            q['modeSource']=valid_text(d['modeSource'],120);q['excludeMode']=integer(d['excludeMode'],0,10)
            a=d['jobs']
            if not isinstance(a,list) or not 1<=len(a)<=64:raise ValueError('Invalid blend jobs')
            q['jobs']=[]
            for t in a:
                inc=t['include']
                if not isinstance(inc,list) or len(inc)>11:raise ValueError('Invalid blend neighbors')
                points=t['pointUids']
                if not isinstance(points,list) or not 1<=len(points)<=300:raise ValueError('Missing planned lineups')
                pointUids=[valid_text(x,120) for x in points]
                if len(set(pointUids))!=len(pointUids):raise ValueError('Duplicate planned lineup UID')
                q['jobs'].append({'uid':valid_text(t['uid'],120),'include':[valid_text(x,120) for x in inc],'pointUids':pointUids})
            if len(set(t['uid'] for t in q['jobs']))!=len(q['jobs']):raise ValueError('Duplicate blend job')
            q['expected']=[]
            if not q['preview']:
                q['expectedDigest']=valid_text(d['expectedDigest'],64)
                if not re.fullmatch(r'[0-9a-f]{64}',q['expectedDigest']):raise ValueError('Missing verified Blend preview digest')
                a=d['expected']
                if not isinstance(a,list) or len(a)!=len(q['jobs']):raise ValueError('Missing blend snapshot')
                for t in a:
                    inc=t['blendList']
                    if not isinstance(inc,list) or len(inc)>128:raise ValueError('Invalid old blend list')
                    q['expected'].append({'uid':valid_text(t['uid'],120),'blend':integer(t['blend'],0,10),'blendMode':integer(t['blendMode'],0,10),'blendList':[valid_text(x,120) for x in inc]})

    elif op=='calCursor090':
        action=d.get('action')
        if action not in ('start','move','stop'):raise ValueError('Invalid cursor action')
        value=d['projector']
        q['projector']={'uid':valid_text(value['uid'],120),'path':valid_text(value['path'],512)}
        if not q['projector']['path'].startswith('objects/projector/'):raise ValueError('Invalid projector path')
        q['action']=action
        if action=='start' and d.get('confirm') is not True:raise ValueError('Confirm physical cursor output')
        if action!='start':q['texture']=valid_text(d['texture'],120)
        if action!='stop':
            if not isinstance(d.get('pixel'),list) or len(d['pixel'])!=2:raise ValueError('Invalid cursor pixel')
            q['pixel']=[integer(x,0,999999) for x in d['pixel']]
    elif op=='calEditor090':
        if type(d.get('open')) is not bool or d.get('confirm') is not True:raise ValueError('Confirm QuickCal output mode')
        value=d['projector']
        q['projector']={'uid':valid_text(value['uid'],120),'path':valid_text(value['path'],512)}
        if not q['projector']['path'].startswith('objects/projector/'):raise ValueError('Invalid projector path')
        q['open']=d['open']
    elif op in ('calRefs090','calLineup090'):
        def binding(value):
            if not isinstance(value,dict):raise ValueError('Invalid calibration binding')
            return {'uid':valid_text(value['uid'],120),'path':valid_text(value['path'],512)}
        q['surface']=binding(d['surface'])
        if not isinstance(d['projectors'],list) or not 1<=len(d['projectors'])<=32:raise ValueError('Select projectors')
        q['projectors']=[binding(row) for row in d['projectors']]
        if len({row['uid'] for row in q['projectors']})!=len(q['projectors']):raise ValueError('Duplicate projector')
        if not isinstance(d['points'],list) or not 1<=len(d['points'])<=128:raise ValueError('Select reference points')
        q['points']=[]
        for row in d['points']:
            name090=row['name']
            if not re.fullmatch(r'd3pbq_[0-9a-f]{24}',name090):raise ValueError('Invalid reference point ID')
            if not isinstance(row['world'],list) or len(row['world'])!=3:raise ValueError('Invalid world position')
            q['points'].append({'name':name090,'world':[number(x,-100000,100000) for x in row['world']]})
        if len({row['name'] for row in q['points']})!=len(q['points']):raise ValueError('Duplicate reference point')
        if op=='calLineup090':
            if len(q['points'])!=1 or len(q['projectors'])!=1 or d.get('confirm') is not True:raise ValueError('Confirm one lineup')
            pixel=d['pixel']
            if not isinstance(pixel,list) or len(pixel)!=2:raise ValueError('Invalid pixel')
            q['pixel']=[integer(x,0,999999) for x in pixel]
        else:
            q['editUnused']=d.get('editUnused') is True
            q['stamp']=d.get('stamp','')
            if q['stamp'] and not re.fullmatch(r'[0-9a-f]{64}',q['stamp']):raise ValueError('Invalid preview stamp')
    elif op in ('inventory050','projectorAudit051'):
        pass

    elif op=='inventory058':
        pass
    elif op=='projectorTargets058':
        q['path']=valid_text(d['path'],512);q['uid']=valid_text(d['uid'])
        if not q['path'].lower().startswith('objects/projector/'):raise ValueError('Invalid projector path')
        for field in ('old','desired'):
            a=d[field]
            if not isinstance(a,list) or len(a)>100 or field=='desired' and not a:raise ValueError('Invalid target list')
            q[field]=[valid_text(x,512) for x in a]
            if len(set(x.lower() for x in q[field]))!=len(a) or any(not x.lower().startswith(('objects/screen2/','objects/ledscreen/')) for x in q[field]):raise ValueError('Invalid screen paths')
    elif op=='feedUndo0534':
        q['preview']=d.get('preview') is True
        if not q['preview']:
            if d.get('confirmUndo') is not True:raise ValueError('Confirm rollback')
            q['batch']=valid_text(d['batch'],120)
    elif op=='feed058':
        if not d.get('machineUid') or d.get('createHeads'):raise ValueError('Physical Feeds: existing Machine and heads only')
        q['deviceCheck']=d.get('deviceCheck') is True
        q['feedUid']=valid_text(d['feedUid'])
        q['units']=d.get('units','pixels')
        if q['units'] not in ('pixels','normalized'):raise ValueError('Invalid Feed coordinates')
        def pair(v):
            if not isinstance(v,list) or len(v)!=2:raise ValueError('Invalid size')
            return [integer(x,1,1000000) for x in v]
        def tile_rect(v,limit):
            if not isinstance(v,list) or len(v)!=4:raise ValueError('Invalid rectangle')
            x,y,w,h=[integer(a,0 if i<2 else 1,1000000) for i,a in enumerate(v)]
            if x+w>limit[0] or y+h>limit[1]:raise ValueError('Rectangle out of bounds')
            return [x,y,w,h]
        q['headResolution']=pair(d['headResolution'])
        if op=='feed058':
            q['feedPath']=valid_text(d['feedPath'],512);q['machineUid']=valid_text(d['machineUid']) if d.get('machineUid') else ''
            if not q['feedPath'].lower().startswith('objects/feedscene/'):raise ValueError('Invalid Feed path')
            q['preview']=d.get('preview') is True
            if not q['preview']:
                stamp=d.get('previewStamp')
                if not isinstance(stamp,str) or not re.fullmatch('[a-f0-9]{64}',stamp):
                    raise ValueError('Feed preview required')
                q['previewStamp']=stamp
                if d.get('externalVerified') is not True:raise ValueError('External outputs not verified')
                q['batch']=valid_text(d['batch'],120)
                q['externalVerified']=True
                external=d.get('externalHeads')
                if not isinstance(external,list) or not 1<=len(external)<=31:raise ValueError('Check external heads')
                q['externalHeads']=sorted(integer(h,1,31) for h in external)
                heads=d.get('verifiedHeads')
                if not isinstance(heads,list) or not 2<=len(heads)<=32:raise ValueError('GUI only or unknown heads')
                q['verifiedHeads']=[[str(x[0]),pair(x[1])] for x in heads]
        head_sizes={}
        q['createHeads']=False;q['sync']=d.get('sync') is True
        if not isinstance(d['tiles'],list) or not 1<=len(d['tiles'])<=256:raise ValueError('Invalid Feed tile count')
        q['tiles']=[]
        for a in d['tiles']:
            full=pair(a['full']);src=tile_rect(a['src'],full);head=integer(a['head'],1,31)
            hs=pair(a['headSize']) if op=='feed058' else q['headResolution']
            if head in head_sizes and head_sizes[head]!=hs:raise ValueError('Inconsistent head raster')
            head_sizes[head]=hs;dst=tile_rect(a['dst'],hs)
            rotation=integer(a.get('rotation',0),0,3)
            if (src[2:][::-1] if rotation%2 else src[2:])!=dst[2:]:raise ValueError('Physical Feed scaling is not enabled')
            q['tiles'].append({'name':name(a['name']),'head':head,'full':full,'src':src,'dst':dst,'headSize':hs,'rotation':rotation})
    elif op in ('mapping2','timeline2'):
        q['name']=name(d['name']);q['units']=d['units']
        if q['units'] not in ('pixels','normalized'): raise ValueError('Select screenRect units')
        def size(v):
            if not isinstance(v,list) or len(v)!=2: raise ValueError('Invalid size')
            return [integer(x,1,1000000) for x in v]
        def region(v,lim):
            if not isinstance(v,list) or len(v)!=4: raise ValueError('Invalid rectangle')
            x,y,w,h=[integer(n,0 if i<2 else 1,1000000) for i,n in enumerate(v)]
            if x+w>lim[0] or y+h>lim[1]: raise ValueError('Region outside canvas')
            return [x,y,w,h]
        def mask(v):
            if v=='': return v
            if not re.fullmatch(r'objects/dxtexture/d3pb_[a-f0-9]{64}(?:\.png(?:\.apx)?|\.apx)',v): raise ValueError('Unexpected mask path')
            return v
        q['canvas']=size(d['canvas']);q['full']=size(d['full']);q['mask']=mask(d.get('mask',''))
        if not isinstance(d['regions'],list) or not 1<=len(d['regions'])<=256: raise ValueError('Region count')
        q['regions']=[{'src':region(r['src'],q['canvas']),'dst':region(r['dst'],q['full']),'mask':mask(r.get('mask',''))} for r in d['regions']]
        for i,a in enumerate(q['regions']):
            x,y,w,h=a['dst']
            for b in q['regions'][:i]:
                X,Y,W,H=b['dst']
                if x<X+W and X<x+w and y<Y+H and Y<y+h: raise ValueError('Overlapping target regions')
        if op=='timeline2':
            q.update(trackUid=valid_text(d['trackUid']),mediaPath=valid_text(d['mediaPath']),layerName=valid_text(d['layerName'],160),start=number(d['start'],0,86400),duration=number(d['duration'],.001,86400))
            q['updateExisting']=d.get('updateExisting') is True
            q['syncTiming']=d.get('syncTiming') is True
            def layer_id(v):
                if not isinstance(v,str) or not re.fullmatch(r'[1-9][0-9]{0,39}',v): raise ValueError('Invalid Layer UID')
                return v
            if d.get('layerUid'): q['layerUid']=layer_id(d['layerUid'])
            claimed=d.get('claimedUids',[])
            if not isinstance(claimed,list) or len(claimed)>1500: raise ValueError('Invalid claimed layers')
            q['claimedUids']=[layer_id(v) for v in claimed]
            for k in ('baseline','timingExpected'):
                if d.get(k) is not None:
                    a=d[k];q[k]={'uid':layer_id(a['uid']),'start':number(a['start'],0,1e9),'length':number(a['length'],0,1e9),'media':valid_text(a['media'],512),'mapping':valid_text(a['mapping'],512)}
                    if not q[k]['media'].startswith('objects/videoclip/') or not q[k]['mapping'].startswith('objects/feedprojection/'): raise ValueError('Invalid baseline resource')
            if q.get('baseline') and q.get('layerUid')!=q['baseline']['uid']: raise ValueError('Baseline UID mismatch')
            q['recoveryCheck']=d.get('recoveryCheck') is True
            if d.get('recoveryExpected'):
                q['recoveryExpected']='create' if d['recoveryExpected']=='create' else layer_id(d['recoveryExpected'])
            if (q['recoveryCheck'] or q.get('recoveryExpected')) and (not q.get('baseline') or not q.get('layerUid') or q['recoveryCheck'] and q.get('recoveryExpected')): raise ValueError('Invalid recovery request')
            if d.get('trackPath'):
                q['trackPath']=valid_text(d['trackPath'],512)
                if not q['trackPath'].startswith('objects/'):raise ValueError('Invalid Track path')
            if not q['mediaPath'].startswith('objects/videoclip/'): raise ValueError('Invalid VideoClip')
    else: raise ValueError('Invalid operation')
    return q
FEED_INVENTORY_0534 = """
import d3
st=state.stage
def text0534(x):
    return x.decode('utf-8','replace') if isinstance(x,bytes) else str(x)
def inventory_feed0534(f):
    if f is None:return None
    heads=[{'head':i,'resolution':[int(c.resolution.x),int(c.resolution.y)],'name':text0534(c.name)} for i,c in enumerate(f.headConfigs)]
    return {'uid':str(f.uid),'path':str(f.path).replace(chr(92),'/').lower(),'heads':heads,'rects':[{'head':int(r.head)} for r in f.feedRects]}
machines=[]
for m in resourceManager.allResources(d3.Machine):
    try:
        machines.append({'name':text0534(m.hostname or m.name),'uid':str(m.uid),'role':str(m.role),'feed':inventory_feed0534(m.feed)})
    except Exception as e:
        machines.append({'error':str(e)})
return {'show0310':True,'status':'OK','identity':[str(getattr(state,'projectName','') or ''),str(st.path),str(st.uid)],'machines':machines}
"""

TECHNICAL_READ_080 = OLD.split("if operation=='probe':",1)[0]+"\n# Fixed read-only engineering snapshot; no resource creation or save.\ncheck_identity()\nimport d3\nimport math\n# Designer imports d3.Exception into the execution namespace.\nBuiltinError080=(Exception,AttributeError,TypeError,ValueError,ArithmeticError,LookupError,RuntimeError,NameError)\nerrors=[]\nlimits={'objBytes':8000000,'vertices':50000,'rects':12000}\ndef txt080(x):\n    if isinstance(x,bytes):return x.decode('utf-8','replace')\n    try:\n        if isinstance(x,unicode):return x\n    except NameError:pass\n    return str(x)\ndef v3080(v):\n    a=[float(v.x),float(v.y),float(v.z)]\n    if not all(not math.isnan(x) and not math.isinf(x) for x in a):raise ValueError('Non-finite vector')\n    return a\ndef v2080(v):\n    a=[float(v.x),float(v.y)]\n    if not all(not math.isnan(x) and not math.isinf(x) for x in a):raise ValueError('Non-finite vector')\n    return a\ndef identity080():\n    s=state.stage\n    return [str(getattr(state,'projectName','') or ''),str(s.path),str(s.uid)]\ndef problem080(where,e):\n    if len(errors)<2000:errors.append({'where':str(where)[:240],'message':str(e)[:500]})\ndef field080(row,k,get):\n    try:row[k]=get()\n    except BuiltinError080 as e:problem080(row.get('path',row.get('uid','unknown'))+'/'+k,e)\ndef bounded080(items,n,where):\n    a=list(items)\n    if len(a)>n:problem080(where,'Limit: '+str(n))\n    return a[:n]\ndef resource080(o):\n    row={'uid':uid(o),'path':path(o)}\n    row['name']=txt080(getattr(o,'name',None) or row['path'].rsplit('/',1)[-1])\n    if row['name'].lower().endswith('.apx'):row['name']=row['name'][:-4]\n    return row\ndef rectangle080(r):\n    a=v2080(r.pos)+v2080(r.size)\n    return a\ndef rect080(r):\n    row={'uid':uid(r),'head':int(r.head),'rotation':int(r.rotationIndex)}\n    field080(row,'rect',lambda:rectangle080(r.rect))\n    field080(row,'screenRect',lambda:rectangle080(r.screenRect))\n    field080(row,'sourceUid',lambda:uid(r.referenceDisplay) if r.referenceDisplay else '')\n    field080(row,'sourcePath',lambda:path(r.referenceDisplay) if r.referenceDisplay else '')\n    field080(row,'outputRect',lambda:rectangle080(r.outputRect()))\n    field080(row,'locked',lambda:bool(r.lock_sizes))\n    field080(row,'contentMode',lambda:int(r.contentMode))\n    field080(row,'maskPath',lambda:path(r.mask) if r.mask else '')\n    return row\ndef scene080(f):\n    if f is None:return None\n    row=resource080(f)\n    field080(row,'heads',lambda:[{'head':i,'name':txt080(c.name),'resolution':v2080(c.resolution)} for i,c in enumerate(bounded080(f.headConfigs,32,row['path']+'/heads'))])\n    rs=bounded080(f.feedRects,limits['rects'],row['path']+'/rects')\n    limits['rects']-=len(rs)\n    row['rects']=[]\n    for r in rs:\n        try:row['rects'].append(rect080(r))\n        except BuiltinError080 as e:problem080(row['path']+'/FeedRect',e)\n    return row\ndef source_faces080(mesh,vertices,count):\n    # Only local, directly named OBJ resources in this project's Mesh folder.\n    import os,re,hashlib\n    name=txt080(state.projectName)\n    rel=txt080(mesh.path).replace(chr(92),'/')\n    if not re.match(r'^[^/\\\\:<>|\"?*\\x00-\\x1f]+\\Z',name) or name.endswith(('.', ' ')):\n        raise ValueError('Unsafe project name')\n    if not re.match(r'^objects/mesh/[a-z0-9_-][a-z0-9_ .-]{0,119}\\.obj\\Z',rel,re.I):\n        raise ValueError('No direct OBJ resource')\n    if not count or len(vertices)!=count*3:\n        raise ValueError('OBJ requires one measured vertex per triangle corner')\n    if any(int(getattr(mesh,k)) for k in ('flip_U','flip_V','swap_U_V')):\n        raise ValueError('Custom UV transform')\n    base=os.path.realpath(txt080(str(d3.paths.appProjectDirectory)))\n    folder=os.path.join(base,name,'objects','Mesh')\n    filename=os.path.join(folder,rel.split('/')[-1])\n    if os.path.normcase(os.path.realpath(filename))!=os.path.normcase(filename) or not os.path.isfile(filename):\n        raise ValueError('Missing or redirected OBJ')\n    size=os.path.getsize(filename)\n    if size<1 or size>min(4000000,limits['objBytes']) or size!=int(mesh.extFileSize):\n        raise ValueError('OBJ size mismatch or limit')\n    limits['objBytes']-=size\n    with open(filename,'rb') as stream:\n        raw=stream.read(size+1)\n    if len(raw)!=size:raise ValueError('OBJ changed while reading')\n    positions=[];uvs=[];faces=[]\n    for line in raw.decode('utf-8-sig').splitlines():\n        fields=line.partition('#')[0].split()\n        if not fields:continue\n        tag=fields[0]\n        if tag in ('o','g','s','vn','usemtl','mtllib'):continue\n        if tag in ('v','vt'):\n            if len(fields)!=(4 if tag=='v' else 3):raise ValueError('Invalid OBJ vector')\n            values=[float(x) for x in fields[1:]]\n            if any(math.isnan(x) or math.isinf(x) for x in values):raise ValueError('Nonfinite OBJ')\n            dest=positions if tag=='v' else uvs\n            if len(dest)>=50000:raise ValueError('OBJ vector limit')\n            dest.append(values)\n            continue\n        if tag!='f' or len(fields)!=4 or len(faces)>=count:raise ValueError('Expected triangulated OBJ')\n        face=[];seen=set()\n        for item in fields[1:]:\n            if not re.match(r'^[1-9][0-9]{0,5}/[1-9][0-9]{0,5}(/[1-9][0-9]{0,5})?\\Z',item):\n                raise ValueError('Expected explicit OBJ position/UV indices')\n            vi,ti=[int(x)-1 for x in item.split('/')[:2]]\n            if vi in seen or vi>=len(positions) or ti>=len(uvs):raise ValueError('Invalid OBJ face')\n            seen.add(vi)\n            n=len(faces)*3+len(face)\n            measured=vertices[n]\n            x,y,z=positions[vi];u,v=uvs[ti]\n            if 'world' not in measured or 'uv' not in measured or any(abs(a-b)>0.00001 for a,b in zip(measured['position']+measured['uv'],[x,y,-z,u,1-v])):\n                raise ValueError('OBJ position or UV mismatch at corner '+str(n))\n            face.append(n)\n        faces.append(face)\n    if len(faces)!=count:raise ValueError('OBJ triangle count mismatch')\n    return dict(topology='VERIFIED_OBJ',faces=faces,meshPath=rel,note='Verified OBJ SHA256 '+hashlib.sha256(raw).hexdigest())\ndef mesh080(o):\n    mesh=o.mesh\n    vv=bounded080(mesh.verts,limits['vertices'],path(o)+'/vertices')\n    limits['vertices']-=len(vv)\n    out=[]\n    try:world=o.world\n    except BuiltinError080 as e:\n        world=None;problem080(path(o)+'/world',e)\n    for v in vv:\n        z={'position':v3080(v.pos)}\n        try:z['uv']=v2080(v.texCoord)\n        except BuiltinError080 as e:problem080(path(o)+'/UV',e)\n        if world is not None:\n            try:z['world']=v3080(world.transform(v.pos))\n            except BuiltinError080 as e:problem080(path(o)+'/world vertex',e)\n        out.append(z)\n    result={'vertices':out,'topology':'NOT_READ','note':'Face indices require API verification'}\n    # Some builds may expose index triples. Accept only actual integer\n    # indices (never triangulate a point cloud or infer ordering).\n    try:\n        triangles=list(mesh.triangles)\n        result['triangleCount']=len(triangles)\n        if len(triangles)>40000 or len(vv)!=len(mesh.verts):raise ValueError('Mesh data limit')\n        # Standard Designer primitive only. Preserve all measured corners; never infer triangle indices.\n        if getattr(mesh,'path',None) and path(mesh)=='objects/mesh/rectangle.apx' and len(out)==4 and len(triangles)==2 and all('world' in v and 'uv' in v for v in out):\n            result.update(topology='NATIVE_RECTANGLE',meshPath=path(mesh),note='Designer rectangle primitive; no triangle indices exposed')\n            return result\n        faces=[]\n        if triangles and all(getattr(t,'indices',None) is None and not hasattr(t,'v0') for t in triangles):\n            result.update(source_faces080(mesh,out,len(triangles)))\n            return result\n        for t in triangles:\n            raw=getattr(t,'indices',None)\n            ids=list(raw) if raw is not None else [getattr(t,k,None) for k in ('v0','v1','v2')]\n            if len(ids)!=3 or any(isinstance(i,bool) or not isinstance(i,int) or i<0 or i>=len(vv) for i in ids) or len(set(ids))!=3:\n                raise ValueError('Triangle index access unsupported')\n            faces.append(ids)\n        if not faces:raise ValueError('Empty topology')\n        result.update(topology='INDEX_TRIPLES',faces=faces,note='Read index triples; verify actual Designer topology')\n    except BuiltinError080+(IOError,OSError) as e:problem080(path(o)+'/triangles',e)\n    return result\ndef display080(o,kind):\n    row=resource080(o);row['kind']=kind\n    field080(row,'resolution',lambda:v2080(o.resolution))\n    if kind=='projector':\n        for k,fn in [('position',lambda:v3080(o.configPosition)),('rotation',lambda:v3080(o.configRotation)),('aim',lambda:v3080(o.configLookAt)),('throw',lambda:float(o.configThrowRatio)),('shift',lambda:v2080(o.configLensShift)),('screens',lambda:[resource080(x) for x in o.screens])]:field080(row,k,fn)\n        row['calibrationProtected']=True\n        try:\n            c=o.config\n            row['calibrationProtected']=bool(c.usingAutoCalibration()) or int(c.numReferencePointsForCurrentPose)>0 or any(len(list(cp.singlePosePoints))>0 for cp in list(c._points))\n        except BuiltinError080 as e:problem080(row['path']+'/calibration',e)\n    else:\n        for k,fn in [('position',lambda:v3080(o.offset)),('rotation',lambda:v3080(o.rotation)),('scale',lambda:v3080(o.scale)),('parent',lambda:resource080(o.parent) if o.parent else None),('mesh',lambda:mesh080(o))]:field080(row,k,fn)\n    return row\ndef mapping080(m):\n    row=resource080(m);row['kind']=type(m).__name__\n    if isinstance(m,FeedProjection):row['kind']='FeedProjection'\n    field080(row,'resolution',lambda:v2080(m.resolution))\n    field080(row,'screens',lambda:[resource080(x) for x in m.screens])\n    field080(row,'maskPath',lambda:path(m.mask) if m.mask else '')\n    field080(row,'mode',lambda:int(m.mode))\n    field080(row,'filtering',lambda:int(m.filtering))\n    field080(row,'clipOutsideRegion',lambda:bool(m.clipOutsideRegion))\n    if isinstance(m,FeedProjection):field080(row,'feed',lambda:scene080(m.feed_scene))\n    if row['kind']=='Parallel':\n        field080(row,'size',lambda:v2080(m.size))\n        for k in ('anchor','lock','pixelBorder','contentMode'):\n            field080(row,k,lambda k=k:int(getattr(m,k)))\n    if row['kind']=='MeshProjection':\n        field080(row,'eyePoint',lambda:v3080(m.eye_point))\n        for k in ('combineScreens','enableWarp','followCamera'):\n            field080(row,k,lambda k=k:int(getattr(m,k)))\n    return row\ndef machine080(m):\n    row=resource080(m)\n    field080(row,'hostname',lambda:txt080(m.hostname or m.name))\n    field080(row,'role',lambda:str(m.role))\n    field080(row,'feed',lambda:scene080(m.feed))\n    return row\nbefore=identity080()\nif before!=q['identity']:raise ValueError('Designer project/Stage identity changed')\nstage=[];seen=set()\nfor group,kind in [(st.ledScreens,'led'),(st.surfaces,'surface'),(st.projectors,'projector')]:\n    for o in bounded080(group,1500,'Stage/'+kind):\n        try:\n            id0=uid(o)\n            if id0 in seen:\n                problem080(path(o),'Duplicate Stage UID');continue\n            seen.add(id0);stage.append(display080(o,kind))\n        except BuiltinError080 as e:problem080('Stage/'+kind,e)\nmappings=[]\ntry:\n    try:projections=resourceManager.allResources(d3.Projection)\n    except BuiltinError080 as e:\n        problem080('Mapping base class',e)\n        projections=resourceManager.allResources(FeedProjection)\n    for m in bounded080(projections,1500,'Mapping'):\n        try:mappings.append(mapping080(m))\n        except BuiltinError080 as e:problem080('Mapping',e)\nexcept BuiltinError080 as e:problem080('Mapping resources',e)\nmachines=[]\nfor m in bounded080(resourceManager.allResources(d3.Machine),32,'Machine'):\n    try:machines.append(machine080(m))\n    except BuiltinError080 as e:problem080('Machine',e)\nactive={}\nfield080(active,'feed',lambda:scene080(state.feed))\nif identity080()!=before:raise ValueError('Designer project/Stage changed during read')\nreturn {'show0310':True,'status':'PARTIAL' if errors else 'OK','identity':before,'stage':stage,'mappings':mappings,'machines':machines,'activeFeed':active.get('feed'),'errors':errors,'limitations':['Mapping inventory: common Projection fields and detailed FeedProjection; other type-specific settings not reconstructed','Mesh topology from validated indices or verified triangulated OBJ; world vertices from Designer transform','FeedRect units and direction retained as native fields; not converted','No Timeline, Tracks, clips, video, audio or texture files read']}\n"

FEED_LOCK_0534=threading.Lock()

def protected_feed534(base,q,solo,execute):
    # Only the local Bridge supplies rollback snapshots. Never accept them from UI.
    import os, pathlib, tempfile, hashlib
    def run(payload):
        solo(base)
        result=execute(base,REMOTE.replace('__PAYLOAD__',repr(json.dumps(payload,ensure_ascii=True,allow_nan=False)),1))
        reply=result.get('value',result)
        if not isinstance(reply,dict):raise ValueError('Invalid Feed reply')
        return reply
    if q['op']=='feed058' and q['preview']:return run(q)
    folder=pathlib.Path.home()/'Library'/'Application Support'/SUPPORT_FOLDER/'Feed recovery'
    key=hashlib.sha256(json.dumps([base,q['identity']]).encode()).hexdigest()
    def persist(data,suffix='.json'):
        folder.mkdir(parents=True,exist_ok=True,mode=0o700)
        with tempfile.NamedTemporaryFile(mode='w',dir=folder,delete=False) as tmp:
            json.dump(data,tmp,allow_nan=False)
            tmp.flush()
            os.fsync(tmp.fileno())
        os.replace(tmp.name,folder/(key+suffix))
    with FEED_LOCK_0534:
        path=folder/(key+'.json')
        journal=json.loads(path.read_text()) if path.exists() else {}
        if q['op']=='feedUndo0534':
            entries=journal.get('entries',[])
            if not entries or journal.get('restored'):raise ValueError('Нет сохранённого изменения Feeds для этой сцены')
            if not q['preview'] and journal['batch']!=q['batch']:raise ValueError('Rollback preview expired')
            for item in reversed(entries):
                if not item.get('done') and run(dict(item['undo'],preview=True))['status']!='UNDO_READY':
                    raise ValueError('Rollback preflight failed')
            if q['preview']:
                return dict(show0310=True,status='UNDO_READY',batch=journal['batch'],feeds=[x['undo']['feedPath'] for x in entries if not x.get('done')])
            for item in reversed(entries):
                if item.get('done'):continue
                if run(dict(item['undo'],preview=False))['status']!='RESTORED':raise ValueError('Rollback failed')
                item['done']=True
                persist(journal)
            journal['restored']=True
            persist(journal)
            return dict(show0310=True,status='RESTORED')
        preview=run(dict(q,preview=True))
        if preview.get('status')!='FEED_PREVIEW' or preview['stamp']!=q['previewStamp']:
            raise ValueError('Feed changed since preview')
        if preview['baseline']['heads']!=q['verifiedHeads']:raise ValueError('Display inventory changed')
        if all(x['action']=='unchanged' for x in preview['diff']):
            return dict(show0310=True,status='APPLIED',created=0,updated=0,reused=len(q['tiles']),hardwareApplied=False)
        if journal.get('batch')!=q['batch']:
            journal=dict(batch=q['batch'],entries=[])
        if journal.get('restored') or any(x['undo']['feedUid']==q['feedUid'] for x in journal['entries']):
            raise ValueError('Repeated Feed transaction')
        # Durable before-image even if communication fails during apply.
        persist(dict(batch=q['batch'],before=preview['baseline'],request=q),'.pending.json')
        reply=run(q)
        if reply.get('status')=='APPLIED':
            undo={k:q[k] for k in ('identity','machineUid','feedPath','feedUid')}
            undo.update(op='feedUndo0534',deviceCheck=q.get('deviceCheck',False),prior=preview['baseline'],expected=reply.pop('after534'))
            journal['entries'].append(dict(undo=undo))
            persist(journal)
            (folder/(key+'.pending.json')).unlink(missing_ok=True)
        return reply

# Python 2 Designer exposes some names as bytes while JSON returns Unicode.
REMOTE_IDENTITY_TEXT = """
def d3pb_identity_text(value):
    if isinstance(value, bytes):
        try:return value.decode('utf-8')
        except UnicodeDecodeError:return value.decode('mbcs')
    try:
        if isinstance(value, unicode):return value
    except NameError:pass
    if isinstance(value, str):return value
    return d3pb_identity_text(str(value))
"""

def unicode_identity_script(script):
    name="str(getattr(state,'projectName','') or '')"
    if name not in script:
        return script
    script=script.replace(name,"d3pb_identity_text(getattr(state,'projectName','') or '')")
    script=script.replace('str(st.path),str(st.uid)','d3pb_identity_text(st.path),d3pb_identity_text(st.uid)')
    script=script.replace('str(s.path),str(s.uid)','d3pb_identity_text(s.path),d3pb_identity_text(s.uid)')
    return REMOTE_IDENTITY_TEXT+script

VIRTUAL_FEEDS_LOCK=threading.Lock()
VIRTUAL_FEEDS_080="# Isolated Feed Scenes. This script never binds a Machine or changes state.feed.\nimport d3\nimport re\ndef need(test,msg):\n    if not test:raise ValueError(msg)\ncheck_identity()\ndef signature(x):\n    return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=True).encode('utf-8')).hexdigest()\ndef binding(o):\n    return [uid(o),path(o)] if o else []\ndef snap(f):\n    if f is None:return []\n    return [binding(f),[xy(c.resolution) for c in f.headConfigs],[[uid(r),binding(r.referenceDisplay),int(r.head),rect(r.screenRect),rect(r.rect),int(r.rotationIndex),binding(r.mask),bool(r.lock_sizes)] for r in f.feedRects]]\ndef protected():\n    return [snap(state.feed),sorted([[uid(m),snap(m.feed) if m.feed else []] for m in resourceManager.allResources(d3.Machine)]),sorted([[uid(m),binding(m.feed_scene)] for m in resourceManager.allResources(FeedProjection)])]\nbefore=protected()\nrefs={}\nfor a in q['sources']:\n    matches=[o for k,items in groups() if k==a['kind'] for o in items if binding(o)==[a['uid'],a['path']]]\n    need(len(matches)==1,'Stage source UID/path mismatch: '+a['id'])\n    o=matches[0]\n    need(near(xy(o.resolution),a['full']),'Resolution mismatch: '+a['id'])\n    refs[a['id']]=o\ndef detached(f):\n    need(not state.feed or uid(f)!=uid(state.feed),'Active feed')\n    need(not any(m.feed and uid(m.feed)==uid(f) for m in resourceManager.allResources(d3.Machine)),'Assigned Machine')\n    need(not any(m.feed_scene and uid(m.feed_scene)==uid(f) for m in resourceManager.allResources(FeedProjection)),'Mapping feed')\ndef verify(f,server):\n    detached(f)\n    cfg=list(f.headConfigs)\n    sizes=server['heads']\n    need(len(cfg)==len(sizes) and all(near(xy(c.resolution),size) for c,size in zip(cfg,sizes)),'Virtual head readback mismatch '+path(f))\n    remaining=list(f.feedRects)\n    for t in server['tiles']:\n        a=[r for r in remaining if binding(r.referenceDisplay)==binding(refs[t['id']]) and int(r.head)==t['head'] and near(rect(r.screenRect),t['src']) and near(rect(r.rect),t['dst']) and int(r.rotationIndex)==t['rotation'] and not r.mask and bool(r.lock_sizes)==t['locked']]\n        need(len(a)==1,'FeedRect mismatch: '+t['id'])\n        remaining.remove(a[0])\n    need(not remaining,'Unexpected FeedRects')\njobs=[]\nfeeds=list(resourceManager.allResources(FeedScene))\ncatalog={path(f):f for f in feeds}\nneed(len(catalog)==len(feeds),'Duplicate Feed Scene path')\nfor i,server in enumerate(q['servers']):\n    ids=set(t['id'] for t in server['tiles'])\n    sources=[a for a in q['sources'] if a['id'] in ids]\n    prefix=signature([identity,q['projectId'],i,server,sources])[:24]\n    label=re.sub('[^a-z0-9]+','_',server['name'].lower()).strip('_')[:32]\n    fp='objects/feedscene/d3pb_v_'+prefix+'_%02d'% (i+1)+('_'+label if label else '')+'.apx'\n    f=catalog.get(fp)\n    if f:verify(f,server)\n    else:need(not resourceManager.exists(fp),'Existing resource unavailable '+fp)\n    jobs.append(dict(path=fp,uid=uid(f) if f else '',name=server['name'],heads=server['heads'],rects=len(server['tiles'])))\nstamp=signature([identity,before,q['projectId'],q['sources'],q['servers'],jobs])\nresult=dict(show0310=True,status='PREVIEW',identity=identity,stamp=stamp,jobs=jobs,protectedHash=signature(before))\nif not q['stamp']:return result\nneed(stamp==q['stamp'],'Designer or plan changed since preview')\nneed(hasattr(FeedScene,'moveToTrash'),'Designer lacks FeedScene rollback')\ncreated=[]\nbatch=[]\ntry:\n    for i,job in enumerate(jobs):\n        if job['uid']:continue\n        fp=job['path'];server=q['servers'][i]\n        st_now=state.stage\n        current=[d3pb_identity_text(state.projectName),d3pb_identity_text(st_now.path),d3pb_identity_text(st_now.uid)]\n        need(current==identity,'Stage changed')\n        need(not resourceManager.exists(fp) and protected()==before,'Protected configuration changed')\n        f=resourceManager.loadOrCreate(fp,FeedScene)\n        batch.append((f,fp,uid(f)))\n        detached(f)\n        need(path(f)==fp and not list(f.feedRects) and not list(f.headConfigs),'Unexpected new resource '+fp)\n        markDirty(f)\n        for head,size in enumerate(server['heads']):\n            f.ensureHeadConfig(head,Int2(*size))\n        for t in server['tiles']:\n            r=add_rect(f)\n            markDirty(r);r.referenceDisplay=refs[t['id']];r.head=t['head']\n            r.lock_sizes=t['locked'];r.rotationIndex=t['rotation']\n            r.rect=Rect(*t['dst']);r.screenRect=Rect(*t['src'])\n        verify(f,server)\n        need(protected()==before,'Protected configuration changed')\n        save(f)\n        verify(f,server)\n        created.append(binding(f))\n    need(protected()==before,'Protected configuration changed after save')\nexcept (Exception, ValueError, RuntimeError, TypeError, AttributeError, LookupError, ArithmeticError, IOError, NameError) as error:\n    failures=[]\n    for f,fp,expected_uid in reversed(batch):\n        try:\n            st_now=state.stage\n            current=[d3pb_identity_text(state.projectName),d3pb_identity_text(st_now.path),d3pb_identity_text(st_now.uid)]\n            need(current==identity and protected()==before,'Protected configuration changed during rollback')\n            need(path(f)==fp and uid(f)==expected_uid,'Resource identity changed during rollback')\n            detached(f)\n            f.moveToTrash()\n            need(not resourceManager.exists(fp),'Resource still exists after rollback')\n        except (Exception, ValueError, RuntimeError, TypeError, AttributeError, LookupError, ArithmeticError, IOError, NameError) as cleanup:\n            failures.append([fp,str(cleanup)])\n    result.update(status='ROLLBACK_INCOMPLETE' if failures else 'ROLLED_BACK',message=str(error),rollback=failures)\n    return result\nresult.update(status='CREATED' if created else 'EXISTING',created=created)\nreturn result\n"

VISIBLE_VIRTUAL_080="# Visible virtual Heads in the current Solo Feed Scene, after the GUI.\nimport d3\ndef need(test,msg):\n    if not test:raise ValueError(msg)\ncheck_identity()\ndef signature(x):\n    return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=True).encode('utf-8')).hexdigest()\ndef binding(o):\n    return [uid(o),path(o)] if o else []\ndef snapshot_rect(r):\n    return [uid(r),binding(r.referenceDisplay),int(r.head),rect(r.screenRect),rect(r.rect),int(r.rotationIndex),binding(r.mask),bool(r.lock_sizes)]\ndef snapshot_heads(f):\n    return [[uid(h),d3pb_identity_text(h.name),xy(h.resolution),str(h.matrixOutputs)] for h in f.headConfigs]\ndef hardware():\n    current=state.stage\n    need([d3pb_identity_text(state.projectName),d3pb_identity_text(current.path),d3pb_identity_text(current.uid)]==identity,'Stage changed')\n    m=d3NetManager.localMachine\n    all_m=list(resourceManager.allResources(d3.Machine))\n    need(m and len(all_m)==1 and uid(all_m[0])==uid(m),'There is more than one Machine')\n    need(m.isGuiVisible and m.hasDedicatedGui,'Cannot identify the dedicated GUI')\n    f=state.feed\n    need(f and m.feed and uid(f)==uid(m.feed),'Cannot identify the local Feed Scene')\n    need(not any(p.feed_scene and uid(p.feed_scene)==uid(f) for p in resourceManager.allResources(FeedProjection)),'Feed Scene is referenced by a Mapping')\n    adapter=m.findDisplayAdapterList()\n    outputs=list(adapter.allOutputs())\n    vfcs=list(adapter.allVfcs())\n    need(len(outputs)==1 and all(int(v.slot)==-1 for v in vfcs),'External display or VFC detected')\n    return f,[binding(m),binding(f),str(outputs[0].mode),[int(v.slot) for v in vfcs]]\ntry:\n    f,devices=hardware()\n    base_heads=snapshot_heads(f)\n    need(bool(base_heads),'The implicit GUI head has no safe stored baseline')\nexcept (Exception, ValueError, RuntimeError, TypeError, AttributeError, LookupError) as error:\n    return dict(show0310=True,status='VISIBLE_UNAVAILABLE',identity=identity,message=str(error))\nbase_rects=[snapshot_rect(r) for r in f.feedRects]\nsources={}\nfor a in q['sources']:\n    hits=[o for k,items in groups() if k==a['kind'] for o in items if binding(o)==[a['uid'],a['path']]]\n    need(len(hits)==1 and near(xy(hits[0].resolution),a['full']),'Stage source UID/path/raster mismatch: '+a['id'])\n    sources[a['id']]=hits[0]\nrows=[]\nprefix='D3PB-V-'+signature([identity,q['projectId'],q['servers'],q['sources']])[:16]\nnext_head=len(base_heads)\nfor i,s in enumerate(q['servers']):\n    for j,size in enumerate(s['heads']):\n        label=prefix+'-%02d-%02d'%(i+1,j+1)\n        matches=[n for n,h in enumerate(base_heads) if h[1]==label]\n        need(len(matches)<=1,'Duplicate named virtual head')\n        n=matches[0] if matches else next_head\n        need(n>=1 and n<=31,'Not enough free virtual slots after the GUI')\n        if not matches:next_head+=1\n        tiles=[t for t in s['tiles'] if t['head']==j]\n        rows.append(dict(server=s['name'],output=j+1,head=n,label=label,size=size,existing=bool(matches),tiles=tiles))\ndef verify_row(row):\n    head=row['head']\n    h=f.headConfigs[head]\n    need(d3pb_identity_text(h.name)==row['label'] and near(xy(h.resolution),row['size']) and not str(h.matrixOutputs),'Virtual head does not match')\n    remaining=[r for r in f.feedRects if int(r.head)==head]\n    for t in row['tiles']:\n        matching=[r for r in remaining if binding(r.referenceDisplay)==binding(sources[t['id']]) and near(rect(r.screenRect),t['src']) and near(rect(r.rect),t['dst']) and int(r.rotationIndex)==t['rotation'] and bool(r.lock_sizes)==t['locked'] and not r.mask]\n        need(len(matching)==1,'Virtual FeedRect does not match')\n        remaining.remove(matching[0])\n    need(not remaining,'Unexpected FeedRect on virtual head')\nfor row in rows:\n    if row['existing']:verify_row(row)\nstamp=signature([identity,devices,base_heads,base_rects,rows])\nresult=dict(show0310=True,status='VISIBLE_PREVIEW',identity=identity,feed=path(f),stamp=stamp,\n            heads=[dict(head=r['head'],label=r['label'],server=r['server'],output=r['output'],size=r['size'],exists=r['existing'],rects=len(r['tiles'])) for r in rows])\nif not q['stamp']:return result\nneed(q['stamp']==stamp,'Designer or layout changed since preview')\nneed(hardware()[1]==devices,'Display inventory changed')\nif all(r['existing'] for r in rows):\n    result.update(status='VISIBLE_EXISTING',created=[])\n    return result\nadded_heads=[]\nadded_rects=[]\ndef baseline_preserved():\n    need(hardware()[1]==devices,'Display inventory changed')\n    need(snapshot_heads(f)[:len(base_heads)]==base_heads,'Previous head changed')\n    need([snapshot_rect(r) for r in f.feedRects if int(r.head)<len(base_heads)]==base_rects,'Previous FeedRect changed')\ntry:\n    markDirty(f)\n    for row in rows:\n        if row['existing']:continue\n        baseline_preserved()\n        n=row['head']\n        need(n==len(list(f.headConfigs)) and n>=1,'Head append conflict')\n        h=f.ensureHeadConfig(n,Int2(*row['size']))\n        added_heads.append(n)\n        markDirty(h);h.name=row['label']\n        for t in row['tiles']:\n            r=add_rect(f)\n            added_rects.append(r)\n            markDirty(r);r.referenceDisplay=sources[t['id']];r.head=n\n            r.lock_sizes=t['locked'];r.rotationIndex=t['rotation']\n            r.rect=Rect(*t['dst']);r.screenRect=Rect(*t['src'])\n        verify_row(row)\n    baseline_preserved()\n    if added_heads:save(f)\n    for row in rows:verify_row(row)\n    baseline_preserved()\nexcept (Exception, ValueError, RuntimeError, TypeError, AttributeError, LookupError, ArithmeticError, IOError) as error:\n    try:\n        need(hardware()[1]==devices,'Display inventory changed before rollback')\n        for r in reversed(added_rects):f.remove(r)\n        for n in reversed(added_heads):\n            need(n==len(list(f.headConfigs))-1 and n>=1,'Head is no longer the last append')\n            f.removeHeadConfig(n)\n        need(snapshot_heads(f)==base_heads and [snapshot_rect(r) for r in f.feedRects]==base_rects,'Rollback differs')\n        save(f)\n        result.update(status='ROLLED_BACK',message=str(error))\n    except (Exception, ValueError, RuntimeError, TypeError, AttributeError, LookupError, ArithmeticError, IOError) as cleanup:\n        result.update(status='ROLLBACK_INCOMPLETE',message=str(error),rollback=str(cleanup))\n    return result\nresult.update(status='VISIBLE_CREATED' if added_heads else 'VISIBLE_EXISTING',created=added_heads)\nreturn result\n"

def validate_virtual_feeds080(d):
    def pair(values,limit=32768):
        if not isinstance(values,list) or len(values)!=2:
            raise ValueError('Two raster dimensions required')
        return [whole(value,1,limit) for value in values]
    def whole(value,minimum,maximum):
        if type(value) is not int or not minimum<=value<=maximum:
            raise ValueError('Integer outside virtual layout limits')
        return value
    def box(values,raster):
        if not isinstance(values,list) or len(values)!=4:
            raise ValueError('Four rectangle coordinates required')
        rect=[whole(v,1 if i>=2 else 0,max(raster)) for i,v in enumerate(values)]
        if any(rect[i]+rect[i+2]>raster[i] for i in range(2)):
            raise ValueError('FeedRect outside raster')
        return rect
    identity=d.get('identity')
    if not isinstance(identity,list) or len(identity)!=3:
        raise ValueError('Refresh Designer Stage')
    stamp=d.get('stamp','')
    if not isinstance(stamp,str) or stamp and not re.fullmatch('[a-f0-9]{64}',stamp):
        raise ValueError('Invalid preview stamp')
    sources={}
    source_list=d.get('sources')
    if not isinstance(source_list,list) or not 1<=len(source_list)<=256:
        raise ValueError('Virtual source count must be between 1 and 256')
    bindings=set()
    for a in source_list:
        id=workspace_id(a['id']);uid=valid_text(a['uid'],120);path=valid_text(a['path'],512)
        if id in sources or uid in bindings or a['kind'] not in ('led','surface','projector'):
            raise ValueError('Duplicate or invalid Stage binding')
        bindings.add(uid)
        sources[id]=dict(id=id,uid=uid,path=path,kind=a['kind'],full=pair(a['full'],1000000))
    servers=[]
    total=0
    server_list=d.get('servers')
    if not isinstance(server_list,list) or not 1<=len(server_list)<=16:
        raise ValueError('Virtual server count must be between 1 and 16')
    for s in server_list:
        if not isinstance(s['heads'],list) or not 1<=len(s['heads'])<=16 or not isinstance(s['tiles'],list):
            raise ValueError('Invalid virtual heads')
        heads=[pair(h) for h in s['heads']]
        total+=len(s['tiles'])
        if total>256:
            raise ValueError('Too many virtual FeedRects')
        tiles=[];occupied={}
        for t in s['tiles']:
            id=workspace_id(t['id'])
            if id not in sources or type(t['locked']) is not bool:
                raise ValueError('Invalid virtual FeedRect source or lock')
            head=whole(t['head'],0,len(heads)-1);dst=box(t['dst'],heads[head])
            prior=occupied.setdefault(head,[])
            if any(all(a[i]<dst[i]+dst[i+2] and dst[i]<a[i]+a[i+2] for i in range(2)) for a in prior):
                raise ValueError('Overlapping FeedRects')
            prior.append(dst)
            tiles.append(dict(id=id,head=head,src=box(t['src'],sources[id]['full']),dst=dst,
                              rotation=whole(t['rotation'],0,3),locked=t['locked']))
        servers.append(dict(name=valid_text(s['name'],100),heads=heads,tiles=tiles))
    if not total:
        raise ValueError('Virtual plan has no assigned FeedRects')
    return dict(identity=[valid_text(x) for x in identity],op='virtualFeed080',projectId=workspace_id(d.get('projectId')),
                stamp=stamp,sources=sorted(sources.values(),key=lambda a:a['id']),servers=servers)

def run_virtual_feeds080(d,target,solo,execute):
    q=validate_virtual_feeds080(d)
    base=target(d)
    prefix=REMOTE.split('def mapping_path',1)[0]
    helpers='def add_rect'+REMOTE.split('def add_rect',1)[1].split('def texture(',1)[0]
    body=VISIBLE_VIRTUAL_080 if d['op']=='visibleVirtual080' else VIRTUAL_FEEDS_080
    script=(prefix+helpers+body).replace('__PAYLOAD__',repr(json.dumps(q,ensure_ascii=True,allow_nan=False)),1)
    with VIRTUAL_FEEDS_LOCK:
        solo(base)
        return execute(base,script)

def show0310(d,target,solo,execute):
    bridge_execute=execute
    def execute(base,script):
        return bridge_execute(base,unicode_identity_script(script))
    op=d.get('op')
    if op in ('virtualFeed080','visibleVirtual080'):return run_virtual_feeds080(d,target,solo,execute)
    if op in ('workspaceInfo','workspaceOpen','projectList','projectSave','projectRead','projectDelete','reportSave','artifactSave'): return workspace_op(d)
    if op in ('updateCheck','updateInstall'):
        return dict(show0310=True,status='PREVIEW',current=SHOW_VERSION,available=False)
    if op=='version': return {'show0310':True,'status':'OK','bridgeVersion':SHOW_VERSION}
    if op=='smartDiscover': return smart_discover()
    if op=='smartConnect': return smart_connect(d,target,solo)
    if op=='iceCapabilities0531':
        b=target(d)
        result={'show0310':True,'status':'OK','version':None,'capabilities':{}}
        for suffix,k in (('/api/session/status/project','project'),('/api/session/status/session','session'),('/api/session/quickcal/referencepoints','references')):
            try:
                x=smart_http(b,suffix);result['capabilities'][k]=x.get('status',{}).get('code')==0
                if k=='project':result['version']=x.get('result',{}).get('version')
            except Exception as e:result['capabilities'][k]=False
        return result
    if op=='feedInventory0534':
        return execute(target(d),FEED_INVENTORY_0534)
    if op=='technicalRead080':
        ident=d.get('identity')
        if not isinstance(ident,list) or len(ident)!=3:raise ValueError('Refresh first')
        q={'op':op,'identity':[valid_text(x) for x in ident]}
        return execute(target(d),TECHNICAL_READ_080.replace('__PAYLOAD__',repr(json.dumps(q,ensure_ascii=True,allow_nan=False)),1))
    if op=='topology050':
        b=target(d)
        info=smart_http(b,'/api/session/status/session').get('result')
        if not isinstance(info,dict) or type(info.get('isRunningSolo')) is not bool:raise ValueError('Invalid session status')
        return {'show0310':True,'status':'OK','session':info,'writesAllowed':info['isRunningSolo']}

    if op=='blend050':
        return show037(dict(d,op='blend'),target,solo,execute)
    if op in ('syncProbe050','syncPose050'):
        from d3pb_show038 import show038
        return show038(dict(d,op='probe' if op=='syncProbe050' else 'screen_pose'),target,solo,execute)

    from urllib.error import HTTPError, URLError
    q={}
    phase='validate'
    try:
        if op=='smartMesh':
            phase='mesh_export'
            q={'name':d.get('object',{}).get('name','')}
            return smart_mesh(d,target,solo,execute)
        if op!='probe': q=validate(d)
        phase='target'
        base=target(d)
        phase='solo'
        solo(base)
        phase='read_scene' if op=='probe' else 'execute'
        if op in ('feed058','feedUndo0534'):return protected_feed534(base,q,solo,execute)
        # Reuse the exact original read-only probe, with errors caught here.
        script=OLD if op=='probe' else REMOTE
        payload={'op':'probe'} if op=='probe' else q
        code=script.replace('__PAYLOAD__',repr(json.dumps(payload,ensure_ascii=True,allow_nan=False)),1)
        if op=='calCursor090':return cursor090(base,q,solo,execute)
        if op in ('calRefs090','calLineup090'):
            with CALIBRATION_LOCK090:
                solo(base)
                result=execute(base,code)
                if op=='calRefs090':return result
                return lineup090(base,q,result,lambda:execute(base,code))
        return execute(base,code)
    except HTTPError as e:
        try: raw=e.read(65536).decode('utf-8','replace')
        except Exception as read_error: raw='Could not read response: '+str(read_error)
        try: detail=json.loads(raw)
        except ValueError: detail=raw
        return {'show0310':True,'status':'DESIGNER_ERROR','operation':op,'phase':phase,'httpStatus':e.code,'serverResponse':detail,'diagnosticVersion':SHOW_VERSION,'target':q.get('name',''),'canvas':q.get('canvas',[]),'regions':q.get('regions',[])}
    except (URLError,TimeoutError,ConnectionError) as e:
        return {'show0310':True,'status':'CONNECTION_ERROR','operation':op,'phase':phase,'message':str(e),'diagnosticVersion':SHOW_VERSION}
    except Exception as e:
        return {'show0310':True,'status':'ERROR','operation':op,'phase':phase,'message':str(e),'errorType':type(e).__name__,'diagnosticVersion':SHOW_VERSION}


CALIBRATION_LOCK090=threading.Lock()
CURSOR_LEASES090={}
CURSOR_IDLE090=30

def cursor090(base,q,solo,execute):
    key=(base,*q['identity'],q['projector']['uid'])
    def run(payload):
        solo(base)
        return execute(base,REMOTE.replace('__PAYLOAD__',repr(json.dumps(payload,ensure_ascii=True,allow_nan=False)),1))
    def arm(texture):
        stop={**q,'action':'stop','texture':texture}
        def expire():
            with CALIBRATION_LOCK090:
                row=CURSOR_LEASES090.get(key)
                if not row or row[1] is not timer:return
                try:run(stop)
                except (OSError,ValueError,RuntimeError):pass
                finally:CURSOR_LEASES090.pop(key,None)
        timer=threading.Timer(CURSOR_IDLE090,expire)
        timer.daemon=True
        CURSOR_LEASES090[key]=(texture,timer)
        timer.start()
    with CALIBRATION_LOCK090:
        row=CURSOR_LEASES090.get(key)
        if q['action']=='start' and row:raise ValueError('A projected cursor is already running')
        if q['action']=='move' and (not row or row[0]!=q['texture']):raise ValueError('Cursor session expired')
        result=run(q)
        value=result.get('value',result)
        if value.get('status') in ('CURSOR_VISIBLE','CURSOR_STOPPED'):
            if row:
                row[1].cancel()
                CURSOR_LEASES090.pop(key,None)
            if value['status']=='CURSOR_VISIBLE':arm(value['texture'])
        return result


def lineup090(base,q,result,readback):
    def unbox(reply):
        return reply.get('value',reply)
    before=unbox(result)
    if before.get('status')!='LINEUP_TARGET' or before.get('identity')!=q['identity']:raise ValueError('QuickCal target not confirmed')
    p,r=before['projector'],before['reference']
    x,y=q['pixel']
    smart_http(base,'/api/session/quickcal/lineupcurrentpose',payload={
        'projector':{'uid':p['uid'],'name':p['name']},
        'referencePoint':{'uid':r['uid'],'name':r['name']},'position':{'x':x,'y':y}})
    after=unbox(readback())
    if after.get('status')!='LINEUP_TARGET' or after.get('identity')!=q['identity'] or after['reference']['uid']!=r['uid'] or after['projector']['uid']!=p['uid']:
        raise ValueError('QuickCal target changed after write; inspect Designer')
    after_p=after['projector']
    matches=[row for row in after_p['points'] if row['uid']==r['uid'] and row['poses']==1 and 'pixel' in row]
    if len(matches)!=1 or math.dist(matches[0]['pixel'],[x,y])>1.5:raise ValueError('QuickCal pixel readback differs; inspect Designer')
    return dict(show0310=True,status='LINEUP_CONFIRMED',projector=after_p,reference=after['reference'],pixel=matches[0]['pixel'])

def normalize_ui_version(html, version):
    if not re.fullmatch(r'\d+\.\d+\.\d+',version): raise ValueError('Invalid app version')
    # Only known display strings and the single project/editor release constant.
    html,n=re.subn(r"(const VERSION\s*=\s*['\"])\d+\.\d+\.\d+(?:\.\d+)?(['\"])",lambda m:m[1]+version+m[2],html,count=1)
    if n!=1: raise ValueError('Editor version constant missing')
    html=re.sub(r'(D3 Project Builder [•·] |D3 PROJECT BUILDER · |D3 Project Builder |<small>|Show Integration |Stage / Mesh · |Sync / Audit |Mapping )0\.\d+\.\d+(?:\.\d+)?',lambda m:m[1]+version,html)
    html=re.sub(r'(Bridge |моста |маршруте |Show )0\.\d+\.\d+(?:\.\d+)?',lambda m:m[1]+version,html)
    html=html.replace(version+' · PREVIEW',version).replace(version+' · TEST BUILD',version)
    html=re.sub(r'D3PB_Show_(?:037|031[012]|0\.\d+\.\d+)_report\.json','D3PB_Show_'+version+'_report.json',html)
    html=re.sub(r'D3PB_Sync_(?:038|0\.\d+\.\d+)_report\.json','D3PB_Sync_'+version+'_report.json',html)
    html=re.sub(r'D3PB_(?:r34_mesh|Stage_0\.\d+\.\d+)_report\.json','D3PB_Stage_'+version+'_report.json',html)
    # Disable legacy startup check (it could offer an obsolete HTML-only package).
    html=html.replace("if(info.feed){try{let r=await api('update/check');","if(false&&info.feed){try{let r=await api('update/check');")
    return html

# Update only this integration module + its marked HTML block. No arbitrary URLs.
def protect_bridge(source):
    # The launcher executes bridge.py before importing any bundled modules.
    import ast
    marker = 'import sys; sys.dont_write_bytecode = True  # D3PB signed resources'
    tree = ast.parse(source)
    index = next(n.lineno - 1 for n in tree.body if not isinstance(n, ast.Expr)
                 and not (isinstance(n, ast.ImportFrom) and n.module == '__future__'))
    lines = source.splitlines(True)
    if lines[index].strip() != marker:
        lines.insert(index, marker + chr(10))
    source=''.join(lines)
    # Older dialogs must not bypass the protected Feed path.
    for module,operation in [('show037','feed'),('show038','feed_move')]:
        token='out='+module+'(d,target,solo,execute)'
        guard="if d.get('op')=='"+operation+"':raise ValueError('Use protected Feeds')"
        if guard not in source and token in source:
            source=source.replace(token,guard+chr(10)+' '*24+token)
    return source

def clear_stage_cache(resources):
    import shutil
    cache = resources / '__pycache__'
    if cache.is_symlink():
        raise ValueError('Unsafe staged Python cache')
    if cache.exists():
        shutil.rmtree(cache)

def local_show_update(d):
    return staged_update(d, pathlib.Path(__file__), SHOW_VERSION)

def staged_update(d, installed_module, installed_version):
    import pathlib, subprocess, hashlib, ast, datetime, shutil, tempfile, os, threading, plistlib, sys
    with SHOW_UPDATE_LOCK:
        action=d.get('op')
        current=installed_version
        root='https://raw.githubusercontent.com/13paranoik37VD/Vladimir_Davydov/'
        def get(url):
            b=subprocess.check_output(['/usr/bin/curl','-q','--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--max-time','25','--max-filesize','524288',url])
            if len(b)>524288:raise ValueError('Update file too large')
            return b
        manifest=get(root+'main/updates/app_manifest.json?d3pb='+str(__import__('time').time_ns()))
        m=json.loads(manifest)
        ref=m['ref']; latest=m['version']
        if not re.fullmatch('[a-f0-9]{40}',ref) or not re.fullmatch(r'\d+\.\d+\.\d+',latest):raise ValueError('Invalid update manifest')
        parse=lambda x:tuple(map(int,x.split('.')))
        available=parse(latest)>parse(current)
        digest=hashlib.sha256(manifest).hexdigest()
        result={'show0310':True,'status':'UPDATE_AVAILABLE' if available else 'UP_TO_DATE','current':current,'latest':latest,'available':available,'sha256':digest}
        if action=='updateCheck' or not available:return result
        if action!='updateInstall' or (d.get('requireVersion') and d['requireVersion']!=latest):raise ValueError('Unexpected update version')
        if d.get('expected')!=digest:raise ValueError('Release changed; check again')
        module=installed_module.resolve()
        if 'AppTranslocation' in str(module): raise ValueError('Move the app to Applications with Finder and reopen')
        editor=pathlib.Path.home()/'Library'/'Application Support'/'D3 Project Builder'/'D3_Project_Builder.html'
        code=get(root+ref+'/updates/show0310.py')
        js=get(root+ref+'/updates/show0310.js')
        for data,k in ((code,'pythonSha256'),(js,'jsSha256')):
            if hashlib.sha256(data).hexdigest()!=m[k]:raise ValueError('Update checksum mismatch')
        code=code.decode('utf-8');js=js.decode('utf-8')
        compile(code,str(module),'exec')
        tree=ast.parse(code)
        declared=next(ast.literal_eval(a.value) for a in tree.body if isinstance(a,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='SHOW_VERSION' for t in a.targets))
        if declared!=latest:raise ValueError('Update version mismatch')
        tail=next(ast.literal_eval(a.value.right) for a in tree.body if isinstance(a,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='REMOTE' for t in a.targets))
        remote=OLD.split("if operation=='probe':",1)[0]+tail
        compile('def userScript():\n'+''.join('    '+x+'\n' for x in remote.splitlines()),'designer_remote','exec')
        begin='// D3PB_SHOW_0310_BEGIN\n';end='// D3PB_SHOW_0310_END\n'
        if '</script' in js.lower() or begin in js or end in js or 'D3PB_SHOW_0310' not in js:raise ValueError('Invalid editor integration')
        old=editor.read_text(encoding='utf-8')
        if old.count(begin)!=1 or old.count(end)!=1 or old.index(begin)>=old.index(end):raise ValueError('Integration block missing')
        new=normalize_ui_version(old[:old.index(begin)]+begin+js.rstrip()+'\n'+end+old[old.index(end)+len(end):],latest)
        if editor.read_text(encoding='utf-8')!=old:raise ValueError('Editor changed; retry')
        stamp=datetime.datetime.now().strftime('%Y%m%d_%H%M%S_%f')
        # Keep Finder version, bridge and seed consistent with the new integration version.
        bundle=module.parents[2]
        plist=bundle/'Contents'/'Info.plist'
        seed=module.with_name('D3_Project_Builder.html')
        bridge=module.with_name('bridge.py')
        pl=plistlib.loads(plist.read_bytes())
        pl['CFBundleShortVersionString']=latest;pl['CFBundleVersion']=latest
        bsrc=protect_bridge(bridge.read_text(encoding='utf-8'))
        bsrc,n=re.subn(r"(?m)^(VERSION\s*=\s*['\"])\d+\.\d+\.\d+(?:\.\d+)?(['\"])",lambda m:m[1]+latest+m[2],bsrc,count=1)
        if n!=1:raise ValueError('Bridge version constant missing')
        compile(bsrc,str(bridge),'exec')
        changes={module:code.encode('utf-8'),editor:new.encode('utf-8'),seed:new.encode('utf-8'),bridge:bsrc.encode('utf-8'),plist:plistlib.dumps(pl)}
        # The app is locally signed. Stage and sign a complete replacement bundle
        # before swapping the directory, otherwise macOS can keep using stale code.
        if sys.platform!='darwin': raise ValueError('This app updater is for macOS')
        support=editor.parent/'Install backups'/stamp
        support.mkdir(parents=True,exist_ok=False)
        old_editor=support/'D3_Project_Builder.html'
        shutil.copy2(editor,old_editor)
        staging=pathlib.Path(tempfile.mkdtemp(prefix='.d3pb-stage-',dir=bundle.parent))
        staged=staging/bundle.name
        app_backup=bundle.with_name(bundle.name+'.backup-'+stamp)
        swapped=False;edited=False
        def atomic(p,data):
            mode=p.stat().st_mode&0o777 if p.exists() else 0o644
            with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as t:
                tmp=pathlib.Path(t.name);t.write(data);t.flush();os.fsync(t.fileno())
            try:os.chmod(tmp,mode);os.replace(tmp,p)
            finally:
                if tmp.exists():tmp.unlink()
        try:
            subprocess.run(['/usr/bin/ditto',str(bundle),str(staged)],check=True)
            clear_stage_cache(staged/'Contents'/'Resources')
            changes[module.with_name('app_manifest.json')]=manifest
            for p,data in changes.items():
                if p!=editor:atomic(staged/p.relative_to(bundle),data)
            subprocess.run(['/usr/bin/codesign','--force','--sign','-','--preserve-metadata=identifier,entitlements',str(staged)],check=True)
            subprocess.run(['/usr/bin/codesign','--verify','--strict',str(staged)],check=True)
            if editor.read_text(encoding='utf-8')!=old:raise ValueError('Editor changed; retry')
            os.replace(bundle,app_backup)
            try:os.replace(staged,bundle);swapped=True
            except BaseException:os.replace(app_backup,bundle);raise
            atomic(editor,new.encode('utf-8'));edited=True
        except BaseException:
            if edited:atomic(editor,old_editor.read_bytes())
            if swapped:
                os.replace(bundle,staging/'failed.app');os.replace(app_backup,bundle)
            raise
        finally:shutil.rmtree(staging,ignore_errors=True)
        return {'show0310':True,'status':'RESTART_REQUIRED','current':latest,'backups':[str(app_backup),str(old_editor)]}


# Local workspace storage. Only fixed folders under Documents; no remote file paths.
import pathlib, datetime, tempfile, os, hashlib, subprocess
WORKSPACE_LOCK=threading.RLock()
PROJECT_MAX=150*1024*1024
REPORT_MAX=16*1024*1024
PROJECT_ID_RE=re.compile(r'[A-Za-z0-9_-]{1,120}')
MANAGED_RE=re.compile(r'^(.*?)--([A-Za-z0-9_-]{1,120})\.d3pb$')

def workspace_paths():
    root=pathlib.Path.home()/'Documents'/APP_FOLDER
    projects=root/'Projects'; reports=root/'Reports'
    for folder in (projects,reports):
        folder.mkdir(parents=True,exist_ok=True)
        if folder.is_symlink() or folder.resolve().parent!=root.resolve():
            raise ValueError('Unsafe workspace folder')
    return root,projects,reports

def workspace_title(name):
    name=re.sub(r'[\x00-\x1f\x7f\\/:*?"<>|]+','_',str(name or 'Untitled')).strip(' .')
    name=name.replace('--','_')
    name=name.encode('utf-8')[:80].decode('utf-8','ignore').strip(' .')
    return name or 'Untitled'

def workspace_id(value):
    if not isinstance(value,str) or not PROJECT_ID_RE.fullmatch(value):
        raise ValueError('Invalid project ID')
    return value

def workspace_write(path,data):
    if path.is_symlink(): raise ValueError('Unsafe file')
    with tempfile.NamedTemporaryFile(dir=path.parent,prefix='.d3pb-',delete=False) as f:
        temp=pathlib.Path(f.name)
        f.write(data);f.flush();os.fsync(f.fileno())
    try: os.replace(temp,path)
    finally:
        if temp.exists(): temp.unlink()

def workspace_project(value):
    if not isinstance(value,dict) or value.get('format')!=1 or not isinstance(value.get('objects'),list) or len(value['objects'])>1500:
        raise ValueError('Invalid .d3pb project')
    workspace_id(value.get('projectId300'))
    if not isinstance(value.get('name'),str): raise ValueError('Invalid project name')
    return value

# 0.5.6: visible names are independent of project identity.
import unicodedata

def named_title(value):
    n=workspace_title(value).replace('\u202e','_')
    return n if n not in ('.','..') else 'Untitled'

def same_name(a,b):
    return unicodedata.normalize('NFC',a).casefold()==unicodedata.normalize('NFC',b).casefold()

def safe_dir(parent,name):
    p=parent/name
    if p.is_symlink(): raise ValueError('Unsafe folder')
    p.mkdir(exist_ok=True)
    if not p.is_dir() or p.resolve().parent!=parent.resolve():raise ValueError('Unsafe folder')
    return p

def marker_id(folder):
    p=folder/'.project-id'
    if p.is_symlink() or not p.is_file() or p.stat().st_size>256:return None
    try:return workspace_id(p.read_text(encoding='ascii').strip())
    except (ValueError,OSError):return None

def unique_name(parent,title,ext='',exclude=None):
    taken=[p.name for p in parent.iterdir() if p!=exclude]
    for i in range(1,10001):
        n=title+('' if i==1 else '_%02d'%i)+ext
        if not any(same_name(n,v) for v in taken):return parent/n
    raise ValueError('No free filename')

def managed_folder(projects,pid,title,create=False):
    matches=[p for p in projects.iterdir() if not p.is_symlink() and p.is_dir() and marker_id(p)==pid]
    if len(matches)>1:raise ValueError('Multiple folders for project; resolve in Finder')
    if matches:return matches[0]
    if not create:return None
    folder=unique_name(projects,named_title(title));folder.mkdir()
    workspace_write(folder/'.project-id',pid.encode('ascii'))
    return folder

def workspace_entries(projects):
    rows=[]; named=set()
    for folder in projects.iterdir():
        if folder.is_symlink() or not folder.is_dir():continue
        pid=marker_id(folder)
        if not pid:continue
        files=[p for p in folder.glob('*.d3pb') if p.is_file() and not p.is_symlink()]
        if len(files)>1:raise ValueError('Multiple project files in '+folder.name)
        if not files:continue
        p=files[0];stat=p.stat()
        rows.append({'id':pid,'name':p.stem,'filename':str(p.relative_to(projects)),'time':int(stat.st_mtime*1000),'bytes':stat.st_size})
        named.add(pid)
    for p in projects.iterdir():
        if p.is_symlink() or not p.is_file():continue
        m=MANAGED_RE.fullmatch(p.name)
        if not m or m[2] in named:continue
        stat=p.stat();rows.append({'id':m[2],'name':m[1],'filename':p.name,'time':int(stat.st_mtime*1000),'bytes':stat.st_size})
    rows.sort(key=lambda r:r['time'],reverse=True)
    return rows

def workspace_json(value,limit):
    data=json.dumps(value,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode('utf-8')
    if len(data)>limit:raise ValueError('Workspace file exceeds size limit')
    return data

def stamp056():return datetime.datetime.now().strftime('%Y-%m-%d_%H-%M-%S_%f')

def project_dirs(folder):
    return {n:safe_dir(folder,n) for n in ('Backups','Reports','Media','Masks','Geometry_OBJ','Test_Patterns','Exports')}

def report_kind(value):
    k=named_title(value or 'Report')
    k=re.sub(r'\.json$','',k,flags=re.I)
    k=re.sub(r'^D3PB_','',k,flags=re.I)
    k=re.sub(r'_(?:0\.\d+\.\d+|0310|037|038|r33|r34_mesh)(?=_|$)','',k,flags=re.I)
    k=re.sub(r'_report$','',k,flags=re.I)
    return {'show':'Show_Build','build':'Build_Sync','stage':'Stage_Build','sync':'Sync_Audit','r33':'Stage_Build'}.get(k.lower(),k or 'Report')

def workspace_op(d):
    op=d.get('op')
    with WORKSPACE_LOCK:
        root,projects,reports=workspace_paths();result={'show0310':True,'status':'OK'}
        if op=='workspaceInfo':return dict(result,root=str(root),projects=str(projects),reports=str(reports))
        if op=='workspaceOpen':
            folder={'projects':projects,'reports':reports,'root':root}.get(d.get('folder'))
            if folder is None:raise ValueError('Unknown workspace folder')
            if d.get('folder')=='reports' and d.get('projectId'):
                current=managed_folder(projects,workspace_id(d['projectId']),'',False)
                if current:folder=safe_dir(current,'Reports')
            subprocess.run(['/usr/bin/open',str(folder)],check=True)
            return dict(result,path=str(folder))
        if op in ('projectList','projectSave','projectDelete'):
            trash=safe_dir(root,'Deleted Projects')
            deleted={path.name.split('@',1)[0] for path in trash.glob('*@*.d3pb') if path.is_file() and not path.is_symlink()}
        if op=='projectList':return dict(result,projects=workspace_entries(projects),deletedIds=sorted(deleted))
        if op=='projectSave':
            p=workspace_project(d.get('project'));pid=workspace_id(p['projectId300']);title=named_title(p['name'])
            if pid in deleted:raise ValueError('Project archived in Deleted Projects; open it as a new copy')
            prior=[r for r in workspace_entries(projects) if r['id']==pid]
            if len(prior)>1:raise ValueError('Multiple files for this project; resolve in Finder')
            if prior and d.get('ifAbsent') is True:return dict(result,status='EXISTING',path=str(projects/prior[0]['filename']))
            data=workspace_json(p,PROJECT_MAX)
            current=projects/prior[0]['filename'] if prior else None
            if current and (current.is_symlink() or current.stat().st_size>PROJECT_MAX):raise ValueError('Unsafe previous project')
            if current and current.parent==projects and workspace_project(json.loads(current.read_bytes()))['projectId300']!=pid:raise ValueError('Legacy project identity mismatch')
            folder=managed_folder(projects,pid,title,True);dirs=project_dirs(folder)
            desired=folder/(title+'.d3pb')
            if desired.is_symlink():raise ValueError('Unsafe project file')
            if desired.exists() and current!=desired and not (current and current.parent==folder and same_name(current.name,desired.name) and os.path.samefile(current,desired)):raise ValueError('Project filename conflict')
            # Preserve the previous file at the first change and periodically during
            # autosave, in addition to the explicit-save and migration checkpoints.
            if current:
                previous=current.read_bytes()
                if previous!=data or current.parent!=folder:
                    latest=max((item.stat().st_mtime for item in dirs['Backups'].glob('*.d3pb')
                                if item.is_file() and not item.is_symlink()),default=0)
                    automatic=datetime.datetime.now().timestamp()-latest>=300
                    if current.parent!=folder or d.get('backup') is True or automatic:
                        back=unique_name(dirs['Backups'],title+'_Before_Save_'+stamp056(),'.d3pb')
                        workspace_write(back,previous)
            if current and current.parent==folder and current!=desired:
                if same_name(current.name,desired.name):
                    # Case-only rename is safe on case-insensitive macOS volumes.
                    workspace_write(current,data);os.replace(current,desired)
                else:
                    workspace_write(current,data);os.replace(current,desired)
            else:
                workspace_write(desired,data)
                if current and current.parent!=folder:
                    # New file and independent backup already exist; remove only old managed file.
                    current.unlink()
            # Rename managed folder only when the project title changes; preserve identity and contents.
            if current and current.parent==folder and current.stem!=title:
                newfolder=unique_name(projects,title,exclude=folder)
                if newfolder!=folder:
                    os.replace(folder,newfolder);desired=newfolder/desired.name
            verified=False
            if d.get('verify') is True:
                if desired.is_symlink() or desired.read_bytes()!=data:raise ValueError('Saved project readback mismatch')
                verified=True
            return dict(result,status='SAVED',path=str(desired),bytes=len(data),verified=verified)
        if op=='projectDelete':
            pid=workspace_id(d.get('id'));matches=[r for r in workspace_entries(projects) if r['id']==pid]
            if len(matches)!=1:raise ValueError('Project not uniquely found')
            p=projects/matches[0]['filename']
            if p.is_symlink() or p.stat().st_size>PROJECT_MAX:raise ValueError('Unsafe project file')
            value=workspace_project(json.loads(p.read_bytes()))
            if value['projectId300']!=pid:raise ValueError('Project ID differs')
            backup=unique_name(trash,pid+'@'+stamp056(),'.d3pb')
            os.replace(p,backup)
            return dict(result,path=str(backup))
        if op=='projectRead':
            pid=workspace_id(d.get('id'));matches=[r for r in workspace_entries(projects) if r['id']==pid]
            if len(matches)!=1:raise ValueError('Project not uniquely found')
            p=projects/matches[0]['filename']
            if p.is_symlink() or p.stat().st_size>PROJECT_MAX:raise ValueError('Unsafe project file')
            value=workspace_project(json.loads(p.read_bytes()))
            if value['projectId300']!=pid:raise ValueError('Project ID differs')
            return dict(result,project=value,path=str(p))
        if op in ('reportSave','artifactSave'):
            pid=workspace_id(d.get('projectId'));title=named_title(d.get('projectName'))
            if op=='reportSave':
                report=d.get('report')
                if report is None or report==[] or report=={} or (isinstance(report,dict) and report.get('entries')==[]):raise ValueError('Empty report: no operations recorded')
                data=workspace_json(report,REPORT_MAX);kind=report_kind(d.get('kind'))
                category='Reports';stem=title+'_'+kind+'_'+stamp056();ext='.json'
            else:
                original=d.get('filename')
                if not isinstance(original,str):raise ValueError('Invalid export filename')
                stem,ext=os.path.splitext(original);stem=named_title(stem);ext=ext.lower()
                if ext not in ('.obj','.png','.csv','.json'):raise ValueError('Unsupported local export')
                raw=d.get('data')
                if not isinstance(raw,str) or len(raw)>90*1024*1024:raise ValueError('Export too large')
                data=base64.b64decode(raw,validate=True)
                if not data or len(data)>64*1024*1024:raise ValueError('Export empty or too large')
                category='Geometry_OBJ' if ext=='.obj' else 'Masks' if ext=='.png' and 'mask' in stem.lower() else 'Test_Patterns' if ext=='.png' and 'test' in stem.lower() else 'Media' if ext=='.png' else 'Exports'
            folder=managed_folder(projects,pid,title,True);dirs=project_dirs(folder)
            path=unique_name(dirs[category],stem,ext);workspace_write(path,data)
            return dict(result,status='SAVED',path=str(path),bytes=len(data))
        raise ValueError('Unknown workspace operation')


# Smart Connect: only read-only probes, no auto ACL or network changes.
import socket, ipaddress, time, urllib.request, urllib.error, concurrent.futures

class SmartNoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def smart_http(base, suffix, script=None, timeout=5, *, payload=None):
    if script is not None:payload={'script':script}
    body=None if payload is None else json.dumps(payload,ensure_ascii=True).encode('ascii')
    req=urllib.request.Request(base.rstrip('/')+suffix,data=body,headers={'Content-Type':'application/json','Connection':'close'})
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),SmartNoRedirect())
    with opener.open(req,timeout=timeout) as response:
        data=response.read(2*1024*1024+1)
    if len(data)>2*1024*1024: raise ValueError('API reply too large')
    value=json.loads(data)
    if not isinstance(value,dict) or value.get('status',{}).get('code')!=0: raise ValueError('Designer API: '+str(value)[:1000])
    return value

def smart_python(base,script,timeout=6):
    v=smart_http(base,'/api/session/python/execute',script,timeout)
    result=v.get('returnValue')
    try: return json.loads(result) if isinstance(result,str) else result
    except ValueError: return result

def smart_ip(host):
    addr=ipaddress.IPv4Address(host)
    if addr.is_unspecified or addr.is_multicast or addr.is_loopback or addr.is_reserved: raise ValueError('Invalid server IPv4')
    return str(addr)

def smart_dns_sd(args,seconds):
    proc=subprocess.Popen(['/usr/bin/dns-sd']+args,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    try:
        try: out,_=proc.communicate(timeout=seconds)
        except subprocess.TimeoutExpired:
            proc.terminate()
            try: out,_=proc.communicate(timeout=1)
            except subprocess.TimeoutExpired:
                proc.kill();out,_=proc.communicate()
        return out.decode('utf-8','replace')
    finally:
        if proc.poll() is None: proc.kill();proc.wait()

def smart_discover_windows():
    try:
        from zeroconf import Zeroconf, ServiceBrowser, IPVersion
    except ImportError as exc:
        raise ValueError('Automatic discovery requires zeroconf. Run py -3 -m pip install zeroconf or enter Designer address manually.') from exc
    service = '_d3director._tcp.local.'
    names = set()
    lock = threading.Lock()

    class Listener:
        def add_service(self, zc, service_type, instance):
            with lock:
                names.add(instance)
        update_service = add_service
        def remove_service(self, zc, service_type, instance):
            with lock:
                names.discard(instance)

    def resolve_service(zc, instance):
        results = []
        try:
            info = zc.get_service_info(service, instance, timeout=3000)
            if not info or not 1 <= info.port <= 65535 or not info.server.lower().rstrip('.').endswith('.local'):
                return results
            for address in info.parsed_addresses(IPVersion.V4Only)[:4]:
                try:
                    host = smart_ip(address)
                    data = smart_http('http://' + host + ':' + str(info.port), '/api/session/status/project', timeout=2).get('result', {})
                    if isinstance(data.get('projectPath'), str) and isinstance(data.get('version'), dict):
                        results.append({'host': host, 'port': info.port, 'name': instance.removesuffix('.' + service), 'version': data['version'], 'projectPath': data['projectPath']})
                except Exception:
                    continue
        except Exception:
            pass
        return results

    with Zeroconf(ip_version=IPVersion.V4Only) as zc:
        browser = ServiceBrowser(zc, service, Listener())
        try:
            time.sleep(4)
            with lock:
                advertised = sorted(names)
        finally:
            browser.cancel()
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            found = [entry for batch in pool.map(lambda instance: resolve_service(zc, instance), advertised[:8]) for entry in batch]
    unique = {(entry['host'], entry['port']): entry for entry in found}
    return {'show0310': True, 'status': 'OK', 'servers': list(unique.values()), 'advertised': len(advertised), 'limited': len(advertised) > 8}


def smart_discover():
    # Browse only advertised Disguise director services; no port sweep.
    if os.name == 'nt':
        return smart_discover_windows()
    service='_d3director._tcp'
    listing=smart_dns_sd(['-B',service,'local.'],4)
    names=[]
    for row in listing.splitlines():
        bits=row.split(None,6)
        if len(bits)==7 and bits[1]=='Add' and bits[4].rstrip('.')=='local' and bits[5].rstrip('.')==service:
            if bits[6] not in names:names.append(bits[6])
    def resolve_service(instance):
        try:
            output=smart_dns_sd(['-L',instance,service,'local.'],3)
            hit=re.search(r'can be reached at\s+([^\s:]+):(\d+)',output)
            if not hit:return []
            hostname,port=hit[1],int(hit[2])
            if not hostname.lower().rstrip('.').endswith('.local') or not 1<=port<=65535:return []
            # dns-sd -G has a bounded lifetime, unlike system DNS resolution.
            reply=smart_dns_sd(['-G','v4',hostname],2)
            result=[]
            for row in reply.splitlines():
                if ' Add ' not in row:continue
                if len(result)>=4:break
                for ip in re.findall(r'(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])',row):
                    try:
                        host=smart_ip(ip)
                        if host=='0.0.0.0':continue
                        data=smart_http('http://'+host+':'+str(port),'/api/session/status/project',timeout=2).get('result',{})
                        if isinstance(data.get('projectPath'),str) and isinstance(data.get('version'),dict):
                            result.append({'host':host,'port':port,'name':instance,'version':data['version'],'projectPath':data['projectPath']})
                    except Exception:continue
            return result
        except Exception:return []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        found=[x for batch in pool.map(resolve_service,names[:8]) for x in batch]
    unique={(x['host'],x['port']):x for x in found}
    return {'show0310':True,'status':'OK','servers':list(unique.values()),'advertised':len(names),'limited':len(names)>8}

SMART_ROOT="def fs_text(v):\n    # d3 path objects can expose UTF-8 bytes under legacy embedded Python.\n    if isinstance(v, bytes):\n        try: return v.decode('utf-8')\n        except UnicodeDecodeError: return v.decode('mbcs')\n    try:\n        if isinstance(v, unicode): return v\n    except NameError: pass\n    return fs_text(str(v)) if not isinstance(v,str) else v\nimport os, d3\nbase=os.path.realpath(fs_text(d3.paths.appProjectDirectory))\nactive=fs_text(getattr(state,'projectName','') or '')\nreported=fs_text(REPORTED_PATH)\nmanual=fs_text(MANUAL_PATH)\ndef norm(p):\n    return os.path.normcase(os.path.realpath(p))\ndef candidate(p):\n    if not p: return None\n    p=os.path.realpath(os.path.join(base,p))\n    if os.path.isfile(p): p=os.path.dirname(p)\n    if not os.path.isdir(os.path.join(p,'objects','Mesh')) or not os.path.isdir(os.path.join(p,'internal')):return None\n    if not norm(p).startswith(norm(base).rstrip(os.sep)+os.sep):return None\n    if os.path.basename(p).lower()!=os.path.basename(active).lower().rsplit('.d3',1)[0]:return None\n    return p\napi=candidate(reported)\nchosen=candidate(manual) if manual else api or candidate(os.path.join(base,active))\nif api and chosen and norm(api)!=norm(chosen):chosen=None\nreturn {'base':base,'active':active,'root':chosen or '', 'reported':reported}\n"


def smart_connect(d,target,solo):
    base=target(d)
    host=smart_ip(d.get('host'))
    checks=[]
    result={'show0310':True,'status':'SMART_CHECK','checks':checks,'ready':False,'root':'','version':None}
    def step(key,label,fn):
        t=time.monotonic()
        try:
            value=fn()
            checks.append({'key':key,'label':label,'ok':True,'ms':round((time.monotonic()-t)*1000),'value':value})
            return value
        except Exception as e:
            code=getattr(e,'code',None)
            detail=str(e)
            if key=='large' and code==500:detail+=' — check nginx temp/client_body_temp write permission on Windows'
            checks.append({'key':key,'label':label,'ok':False,'httpStatus':code,'message':detail})
            return None
    def route_check():
        p=subprocess.run(['/sbin/route','-n','get',host],capture_output=True,text=True,timeout=3,check=True)
        m=re.search(r'interface:\s+(\S+)',p.stdout)
        if not m:raise ValueError('No network interface')
        return m[1]
    step('route','Network route',route_check)
    def port_check():
        with socket.create_connection((host,int(d.get('port',80))),timeout=3):return 'TCP OK'
    if step('port','API port',port_check) is None:return result
    def project_check():
        v=smart_http(base,'/api/session/status/project').get('result')
        if not isinstance(v,dict) or not isinstance(v.get('version'),dict):raise ValueError('Unexpected project response')
        return v
    info=step('project','Designer / project',project_check)
    if info is None:return result
    result['version']=info.get('version')
    def solo_check():
        # Enforce the existing Bridge Solo check as well as direct API status.
        v=smart_http(base,'/api/session/status/session').get('result',{})
        if v.get('isRunningSolo') is not True:raise ValueError('Only Solo test projects support Build')
        solo(base)
        return 'Solo'
    if step('solo','Solo safety',solo_check) is None:return result
    def python_check(pad=0):
        v=smart_python(base,'return 123\n#'+('x'*pad))
        if str(v)!='123':raise ValueError('Unexpected Python return value')
        return 'OK'
    if step('python','Python API',python_check) is None:return result
    if step('large','Large HTTP request (12 KB)',lambda:python_check(12000)) is None:return result
    def root_check():
        reported=info.get('projectPath') or ''
        manual=d.get('root') or ''
        if not isinstance(reported,str) or not isinstance(manual,str) or max(len(reported),len(manual))>2048:raise ValueError('Invalid project path')
        # JSON strings with explicit Unicode escapes work in Python 2 and 3.
        def expr(v):return 'json.loads('+repr(json.dumps(v,ensure_ascii=True))+')'
        script='import json\n'+SMART_ROOT.replace('REPORTED_PATH',expr(reported),1).replace('MANUAL_PATH',expr(manual),1)
        value=smart_python(base,script)
        if not isinstance(value,dict) or not value.get('root'):raise ValueError('Active project directory not verified: '+str(value)[:1000])
        return value
    root=step('root','Active project folder',root_check)
    if root is None:return result
    result['root']=root['root']
    def unicode_check():
        # Folder resolution used the Unicode-aware helper; actual writes are verified separately.
        if not result['root'].isascii():return 'Unicode verified for root; mesh/media transfer experimental'
        return 'ASCII path'
    step('unicode','Path compatibility',unicode_check)
    result['ready']=all(x['ok'] for x in checks)
    return result


def corrected_obj054(obj):
    """Compensate Designer OBJ local Z reflection, keeping UV per vertex."""
    points=[]; lines=[]
    for row in obj.splitlines():
        if row.startswith('v '):
            x,y,z=map(float,row.split()[1:])
            if not all(math.isfinite(a) for a in (x,y,z)):raise ValueError('Nonfinite OBJ vertex')
            points.append((x,y,z))
    if not points:raise ValueError('Empty OBJ')
    extent=[[fn(p[i] for p in points) for i in range(3)] for fn in (min,max)]
    # Planar zero-Z meshes already worked; preserve their original winding.
    reflected=any(abs(p[2])>1e-9 for p in points)
    if not reflected:return obj,extent,False
    for row in obj.splitlines():
        if row.startswith('v '):
            x,y,z=map(float,row.split()[1:])
            row='v %.9f %.9f %.9f'%(x,y,-z if z else 0.0)
        elif row.startswith('f '):
            a=row.split()
            if len(a)!=4:raise ValueError('Expected triangulated OBJ')
            row=' '.join((a[0],a[1],a[3],a[2]))
        lines.append(row)
    return '\n'.join(lines)+'\n',extent,True

# Retain the original screen UID, original OBJ file, and all Mapping/Track links.
MESH_REPAIR054 = r"""
import hashlib
def v3(v):return [float(v.x),float(v.y),float(v.z)]
def bounds(m):return [v3(v) for v in m.extent]
def near(a,b):return len(a)==len(b) and all(abs(x-y)<=max(.0001,abs(y)*.000001) for x,y in zip(a,b))
def extent_ok(m):
    actual=bounds(m)
    return len(actual)==2 and all(near(a,b) for a,b in zip(actual,q['extent']))
def answer(status,**kw):
    d={'mesh036':True,'mesh054':True,'status':status,'name':name,'expectedExtent':q['extent']}
    d.update(kw);return d
def filehash(p):
    with open(p,'rb') as f:return hashlib.sha256(f.read(750001)).hexdigest()
import d3
surface_mode=q.get('meshRole0517')=='surface'
screen_class=d3.Screen2 if surface_mode else LedScreen
screen_list=state.stage.surfaces if surface_mode else state.stage.ledScreens
other_class=LedScreen if surface_mode else d3.Screen2
other_list=state.stage.ledScreens if surface_mode else state.stage.surfaces
if any(key(s)==keyname for s in other_list) or any(key(s)==keyname for s in resourceManager.allResources(other_class)):
    return answer('TYPE_CONFLICT',message='Existing resource of different screen class; preserved')
def count0517():return len([s for s in screen_list if key(s)==keyname])
count=count0517()
existing=[s for s in resourceManager.allResources(screen_class) if key(s)==keyname]
stage_s=[s for s in screen_list if key(s)==keyname]
if count>1 or len(existing)>1:return answer('DUPLICATE_EXISTING')
if bool(count)!=bool(existing):return answer('EXISTING_NOT_IN_STAGE')
s=stage_s[0] if count else None
if s is not None and str(s.uid)!=str(existing[0].uid):return answer('RESOURCE_CONFLICT')
meshname=q['meshName']
oldpath=os.path.join(folder,name+'.obj')
newpath=os.path.join(folder,meshname+'.obj')
old=None
if s is not None:
    old=s.mesh
    if old is None:return answer('MESH_CONFLICT',message='Existing screen has no mesh')
    if key(old)==meshname.lower():
        if not os.path.isfile(newpath) or filehash(newpath)!=q['newHash'] or not extent_ok(old):
            return answer('MESH_CONFLICT',message='Existing corrected mesh differs',actualExtent=bounds(old))
        return answer('SKIP_EXISTING',actualExtent=bounds(old),screen=str(s.path),uid=str(s.uid))
    if not q['reflected']:
        if key(old)==keyname and os.path.isfile(oldpath) and filehash(oldpath)==q['oldHash'] and extent_ok(old):
            return answer('SKIP_EXISTING',actualExtent=bounds(old),screen=str(s.path),uid=str(s.uid))
        return answer('MESH_CONFLICT',message='Existing planar mesh differs; preserved')
    if not q['repairExisting']:return answer('MESH_REPAIR_REQUIRED',message='Enable repair of existing OBJ')
    if surface_mode:
        for p in state.stage.projectors:
            if any(str(x.uid)==str(s.uid) for x in p.screens):
                try:
                    c=p.config
                    protected=bool(c.usingAutoCalibration()) or int(c.numReferencePointsForCurrentPose)>0 or any(len(list(cp.singlePosePoints))>0 for cp in list(c._points))
                except Exception:protected=True
                if protected:return answer('MESH_CONFLICT',message='QuickCal-protected surface; mesh preserved')
    alt=q.get('uvAlternateName0515')
    altpath=os.path.join(folder,alt+'.obj') if alt else ''
    alternate_ok=bool(alt and key(old)==alt.lower() and os.path.isfile(altpath) and filehash(altpath)==q.get('uvAlternateHash0515') and extent_ok(old))
    if not alternate_ok and (key(old)!=keyname or not os.path.isfile(oldpath) or filehash(oldpath)!=q['oldHash']):
        return answer('MESH_CONFLICT',message='Original OBJ does not exactly match this project; preserved')
    if any(int(getattr(old,k,0)) for k in ('flip_U','flip_V','swap_U_V')):
        return answer('MESH_CONFLICT',message='Existing mesh has custom UV flips; preserved')
    if not near(v3(s.scale),[1,1,1]) or not near([float(s.resolution.x),float(s.resolution.y)],q['resolution']):
        return answer('MESH_CONFLICT',message='Existing scale or resolution differs; preserved')
    old_expected=[q['extent'][0][:2]+[-q['extent'][1][2]],q['extent'][1][:2]+[-q['extent'][0][2]]]
    if not alternate_ok and not all(near(a,b) for a,b in zip(bounds(old),old_expected)):
        return answer('MESH_CONFLICT',message='Old mesh does not match expected reflected bounds; preserved',actualExtent=bounds(old))
data=q['obj'].encode('ascii')
if os.path.exists(newpath):
    if filehash(newpath)!=q['newHash']:return answer('MESH_CONFLICT',message='Corrected OBJ name occupied; no overwrite')
else:
    fd=os.open(newpath,os.O_WRONLY|os.O_CREAT|os.O_EXCL|getattr(os,'O_BINARY',0))
    with os.fdopen(fd,'wb') as f:f.write(data)
meshes=[m for m in resourceManager.allResources(MeshFromObj) if key(m)==meshname.lower()]
if len(meshes)!=1:return answer('WAIT_REOPEN' if not meshes else 'AMBIGUOUS_MESH',path=newpath)
m=meshes[0]
if not extent_ok(m):return answer('MESH_EXTENT_MISMATCH',actualExtent=bounds(m),message='No assignment: Designer geometry differs')
# Read imported vertex/UV samples for diagnostics. Extent is the mandatory gate.
samples=[]
try:
    for v in list(m.verts)[:8]:
        samples.append(v3(v.pos)+[float(v.texCoord.x),float(v.texCoord.y)])
except Exception:pass
if s is not None:
    before=str(s.uid);oldmesh=str(old.path)
    try:
        markDirty(s);s.mesh=m
        if str(s.mesh.path)!=str(m.path) or str(s.uid)!=before or not extent_ok(s.mesh):
            raise ValueError('Corrected mesh readback failed')
        s.saveOnDelete()
    except Exception as e:
        try:
            s.mesh=old;s.saveOnDelete()
            if str(s.mesh.path)!=oldmesh:raise ValueError('Old mesh not restored')
        except Exception as er:return answer('MESH_ROLLBACK_FAILED',message=str(e),rollback=str(er))
        return answer('MESH_RESTORED',message=str(e))
    return answer('UPDATED',screen=str(s.path),uid=before,previousMesh=oldmesh,mesh=str(m.path),actualExtent=bounds(m),vertexSamples=samples)
p='objects/'+('screen2' if surface_mode else 'ledscreen')+'/'+name+'.apx'
if resourceManager.exists(p):return answer('RESOURCE_CONFLICT')
s=resourceManager.loadOrCreate(p,screen_class)
if not isinstance(s,screen_class):return answer('TYPE_CONFLICT',message='Created resource class differs; not appended')
s.mesh=m;s.scale=Vec(1,1,1);s.offset=Vec(*q['pos']);s.rotation=Vec(*q['rot']);s.resolution=Vec2(*q['resolution'])
if str(s.mesh.path)!=str(m.path) or not extent_ok(s.mesh):return answer('MESH_CONFLICT',message='New resource mesh not confirmed')
if not near(v3(s.offset),q['pos']) or not near(v3(s.rotation),q['rot']):return answer('MESH_CONFLICT',message='New screen pose readback mismatch')
markDirty(state.stage)
if count0517()==0:screen_list.append(s)
s.saveOnDelete();state.stage.saveOnDelete()
return answer('CREATED' if count0517()==1 else 'STAGE_COUNT_ERROR',screen=str(s.path),uid=str(s.uid),mesh=str(m.path),actualExtent=bounds(m),vertexSamples=samples)
"""

def smart_mesh(d,target,solo,execute):
    # Reuse tested geometry builder; adapt only its Windows path types.
    from d3pb_mesh036 import obj_file, REMOTE036
    base=target(d);solo(base)
    identity=d.get('identity')
    if not isinstance(identity,list) or len(identity)!=3:raise ValueError('Refresh first')
    identity=[valid_text(x) for x in identity]
    root=valid_text(d.get('root'),2048)
    if not re.match(r'^[A-Za-z]:[\\/]',root) or not ntpath.isabs(root):raise ValueError('Full Windows project path required')
    import hashlib
    source=d['object']
    role=source.get('meshRole0517','led')
    if role not in ('surface','led') or (role=='surface' and (source.get('type')!='model' or not source.get('mapped') or not source.get('hasUV'))):raise ValueError('Invalid mesh role')
    original,meta=obj_file(source)
    meta['meshRole0517']=role
    obj,extent,reflected=corrected_obj054(original)
    mode=source.get('uvExport0515')
    alternate=None
    if mode in ('mirror','normal'):
        import copy
        mirrored=copy.deepcopy(source)
        uv=mirrored.get('uvs',[])
        faces=mirrored.get('faces',[])
        if mirrored.get('type')!='model' or len(uv)!=24 or len(faces)!=6 or any(len(f)!=4 for f in faces):
            raise ValueError('UV correction only supports canonical cube faces')
        indices=[p[1] for f in faces for p in f]
        if sorted(indices)!=list(range(24)):raise ValueError('Cube UV indices are not independent')
        for f in faces:
            ids=[p[1] for p in f]
            low=min(uv[i][0] for i in ids);high=max(uv[i][0] for i in ids)
            if high-low<=1e-8:raise ValueError('Degenerate UV face')
            for i in ids:uv[i][0]=low+high-uv[i][0]
        mirror_original,_=obj_file(mirrored)
        mirror_obj,mirror_extent,mirror_reflected=corrected_obj054(mirror_original)
        if mirror_extent!=extent or mirror_reflected!=reflected:raise ValueError('UV changed geometry')
        alternate=obj if mode=='mirror' else mirror_obj
        if mode=='mirror':obj=mirror_obj
        if not reflected:raise ValueError('Expected volumetric cube')
        alt_digest=hashlib.sha256(alternate.encode('ascii')).hexdigest()
        meta.update(uvAlternateHash0515=alt_digest,uvAlternateName0515=meta['name'][:43]+'_z054_'+alt_digest[:16],uvMode0515=mode)
    digest=hashlib.sha256(obj.encode('ascii')).hexdigest()
    meshname=meta['name'][:43]+'_z054_'+digest[:16] if reflected else meta['name']
    meta.update(meshName=meshname,extent=extent,reflected=reflected,oldHash=hashlib.sha256(original.encode('ascii')).hexdigest(),newHash=digest,repairExisting=d.get('repairExisting') is True)
    if len(obj)>750000:raise ValueError('Mesh too large for pilot (750 KB OBJ). No transfer.')
    info=smart_http(base,'/api/session/status/project').get('result',{})
    reported=info.get('projectPath') or ''
    if not isinstance(reported,str) or len(reported)>2048:raise ValueError('Invalid reported project path')
    meta.update(obj=obj,windowsProjectRoot=root,apiProjectPath=reported,expectedIdentity=identity)
    helper=SMART_ROOT.split('import os, d3',1)[0]
    if "count = stage_count()" not in REMOTE036:raise ValueError('Unsupported installed mesh module')
    script=REMOTE036.split("count = stage_count()",1)[0]+MESH_REPAIR054
    old="base = str(d3.paths.appProjectDirectory)"
    if old not in script:raise ValueError('Unsupported installed mesh module')
    script=script.replace(old,helper+"base = fs_text(d3.paths.appProjectDirectory)",1)
    script=script.replace("reported = q.get('apiProjectPath', '')","reported = fs_text(q.get('apiProjectPath', ''))",1)
    script=script.replace("active_name = str(getattr(state, 'projectName', '') or '')","active_name = fs_text(getattr(state, 'projectName', '') or '')\nif [active_name,fs_text(state.stage.path),str(state.stage.uid)]!=q['expectedIdentity']:raise ValueError('Active project or Stage changed')",1)
    script=script.replace("requested = q['windowsProjectRoot']","requested = fs_text(q['windowsProjectRoot'])",1)
    if "expectedIdentity" not in script:raise ValueError('Mesh identity check missing')
    return execute(base,script.replace('PAYLOAD034',repr(json.dumps(meta,ensure_ascii=True,allow_nan=False)),1))
