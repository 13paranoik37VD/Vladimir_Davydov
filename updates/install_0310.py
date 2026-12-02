#!/usr/bin/env python3
"""Install 0.3.10 pilot on top of 0.3.7/0.3.8. Retains Mapping 0.3.9."""
import pathlib, re, os, sys, shutil, tempfile, subprocess, datetime, ast, hashlib
HOME=pathlib.Path.home()
BASE='https://raw.githubusercontent.com/13paranoik37VD/Vladimir_Davydov/8238a4e513ef4aa10fce0185a41cd0037ebcfab9/updates/'
BEGIN='// D3PB_SHOW_0310_BEGIN\n'
END='// D3PB_SHOW_0310_END\n'
def get(name):
    b=subprocess.check_output(['/usr/bin/curl','-q','--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--max-time','30','--max-filesize','524288',BASE+name])
    if len(b)>524288:raise ValueError('File too large')
    hashes={'show0310.py':'d2858320de57bc4d29e522181c498b879f8bd7ebe5ad61106c8eae4ba57452d6','show0310.js':'fd51736b91b6f55046b528f9c00f052c61a50c5e790edc979987e37ec38187d0'}
    if hashlib.sha256(b).hexdigest()!=hashes[name]:raise ValueError('Release checksum mismatch')
    return b.decode('utf-8')
def patch_bridge(s):
    if '/bridge/show/0310' in s:
        if 'from d3pb_show0310 import show0310' not in s:raise ValueError('Route conflict')
        return s
    found=list(re.finditer(r"(?m)^([ \t]*)elif\s+path\s*==\s*(['\"])/bridge/show/037\2\s*:",s))
    if len(found)!=1:raise ValueError('Expected working 0.3.7/0.3.8 route')
    m=found[0];i=m.group(1)
    return s[:m.start()]+i+"elif path=='/bridge/show/0310':\n"+i+"    from d3pb_show0310 import show0310\n"+i+"    out=show0310(d,target,solo,execute)\n"+s[m.start():]
def patch_html(s,js):
    if 'D3PB_SHOW_037' not in s or not re.search(r"const VERSION\s*=\s*['\"]0\.3\.[78]['\"]",s):raise ValueError('Expected existing editor 0.3.7/0.3.8')
    if '</script' in js.lower() or BEGIN in js or END in js or 'D3PB_SHOW_0310' not in js:raise ValueError('Invalid UI')
    block=BEGIN+js.rstrip()+'\n'+END
    if BEGIN in s:
        if s.count(BEGIN)!=1 or s.count(END)!=1:raise ValueError('Duplicate 0310 block')
        return s[:s.index(BEGIN)]+block+s[s.index(END)+len(END):]
    anchor='initialize().catch(e=>{'
    if s.count(anchor)!=1:raise ValueError('Unknown editor layout')
    return s.replace(anchor,block+'\n'+anchor,1)
def atomic(p,data):
    mode=p.stat().st_mode&0o777 if p.exists() else 0o644
    with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as f:
        t=pathlib.Path(f.name);f.write(data);f.flush();os.fsync(f.fileno())
    try:os.chmod(t,mode);os.replace(t,p)
    finally:
        if t.exists():t.unlink()
def install():
    app='D3 Project Builder.app'
    roots=[pathlib.Path('/Applications')/app,HOME/'Applications'/app,HOME/'Desktop'/app,HOME/'Downloads'/app]
    roots+=list((HOME/'Downloads').glob('d3_builder_*/'+app))+list((HOME/'Desktop').glob('d3_builder_*/'+app))
    paths=list(dict.fromkeys((a/'Contents'/'Resources'/'bridge.py').resolve() for a in roots if (a/'Contents'/'Resources'/'bridge.py').is_file() and (a/'Contents'/'Resources'/'d3pb_show037.py').is_file()))
    if not paths:raise ValueError('Working application not found')
    if len(paths)>1:
        for i,p in enumerate(paths,1):print(i,p)
        n=int(input('Select app: '))
        if not 1<=n<=len(paths):raise ValueError('Cancelled')
        bridge=paths[n-1]
    else:bridge=paths[0]
    editor=HOME/'Library'/'Application Support'/'D3 Project Builder'/'D3_Project_Builder.html'
    module=bridge.with_name('d3pb_show0310.py')
    oldbridge=bridge.read_text(encoding='utf-8');oldhtml=editor.read_text(encoding='utf-8')
    code=get('show0310.py');js=get('show0310.js')
    compile(code,str(module),'exec')
    # Compile the fixed Designer script in a function, the same wrapping used by execute API.
    oldmod=ast.parse(bridge.with_name('d3pb_show037.py').read_text(encoding='utf-8'))
    oldremote=next(ast.literal_eval(a.value) for a in oldmod.body if isinstance(a,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='REMOTE' for t in a.targets))
    modast=ast.parse(code)
    remote_tail=next(ast.literal_eval(a.value.right) for a in modast.body if isinstance(a,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='REMOTE' for t in a.targets))
    remote=oldremote.split("if operation=='probe':",1)[0]+remote_tail
    compile('def userScript():\n'+''.join('    '+line+'\n' for line in remote.splitlines()),'designer_remote','exec')
    newbridge=patch_bridge(oldbridge);newhtml=patch_html(oldhtml,js)
    compile(newbridge,str(bridge),'exec')
    if bridge.read_text(encoding='utf-8')!=oldbridge or editor.read_text(encoding='utf-8')!=oldhtml:raise ValueError('Files changed; close app first')
    changes=[(module,code),(bridge,newbridge),(editor,newhtml)]
    stamp=datetime.datetime.now().strftime('%Y%m%d_%H%M%S_%f')
    backups={};written=[]
    for p,s in changes:
        if p.exists():
            b=p.with_name(p.name+'.before_0310_'+stamp);shutil.copy2(p,b);backups[p]=b
    try:
        for p,s in changes:
            atomic(p,s.encode('utf-8'));written.append(p)
    except BaseException:
        for p in reversed(written):
            if p in backups:atomic(p,backups[p].read_bytes())
            elif p.exists():p.unlink()
        raise
    print('Installed Mapping / Timeline 0.3.11. GitHub integration updates enabled. Core and Stage retained.')
    print('Open:',bridge.parents[2])
    print('Backups:',*backups.values(),sep='\n')
if __name__=='__main__':
    try:install()
    except Exception as e:sys.exit('INSTALL STOPPED: '+str(e))
