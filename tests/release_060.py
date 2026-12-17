"""Install a local candidate through the previous updater in a temporary Mac home."""
import ast,hashlib,json,os,subprocess,sys,tempfile,shutil
from pathlib import Path
from unittest.mock import patch
src=Path(os.environ.get('D3PB_PREVIOUS_APP','/Applications/D3 Project Builder.app'))
sys.path.insert(0,str(src/'Contents/Resources'))
import d3pb_show0310 as old
assert old.SHOW_VERSION in ('0.6.1','0.8.0')
files={name:Path('updates',name).read_bytes() for name in ['show0310.js','show0310.py']}
version=next(ast.literal_eval(n.value) for n in ast.parse(files['show0310.py']).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='SHOW_VERSION' for t in n.targets))
files['app_manifest.json']=json.dumps(dict(version=version,ref='b'*40,jsSha256=hashlib.sha256(files['show0310.js']).hexdigest(),pythonSha256=hashlib.sha256(files['show0310.py']).hexdigest())).encode()
def offline(argv,**kw):
    assert argv[0]=='/usr/bin/curl'
    return files[argv[-1].split('?')[0].split('/')[-1]]
with tempfile.TemporaryDirectory() as tmp:
    home=Path(tmp).resolve()
    app=home/'D3 Project Builder.app'
    subprocess.run(['ditto',src,app],check=True)
    res=app/'Contents/Resources'
    support=home/'Library/Application Support/D3 Project Builder'
    support.mkdir(parents=True)
    editor=support/'D3_Project_Builder.html'
    shutil.copyfile(res/editor.name,editor)
    with patch.dict(os.environ,HOME=str(home)),patch('subprocess.check_output',offline):
        assert Path.home()==home
        r=old.staged_update(dict(op='updateInstall',expected=hashlib.sha256(files['app_manifest.json']).hexdigest()),res/'d3pb_show0310.py',old.SHOW_VERSION)
    assert r['status']=='RESTART_REQUIRED' and all(Path(f).exists() for f in r['backups'])
    assert files['show0310.js'].strip() in editor.read_bytes() and editor.read_bytes()==(res/editor.name).read_bytes()
    env=dict(os.environ,HOME=str(home),D3PB_HOME=str(support))
    with subprocess.Popen(['python3','-u','bridge.py','--seed',editor.name,'--port','18767','--no-browser'],cwd=res,env=env,stdout=subprocess.PIPE) as proc:
        try:
            assert b'18767' in proc.stdout.readline()
            subprocess.run(['node',os.environ.get('D3PB_UI_TEST','tests/ui_060.js')],check=True,
                           env=dict(os.environ,D3PB_TEST_VERSION=version))
            assert list((home/'Documents/D3 Project Builder/Projects').rglob('*.d3pb'))
        finally:proc.terminate()
    subprocess.run(['codesign','--verify','--strict','--deep',app],check=True)
