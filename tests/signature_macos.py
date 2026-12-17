"""Run on macOS with an installed app. Only sign disposable copies."""
import os, ast, pathlib, shutil, subprocess, sys, tempfile
from pathlib import Path

def check(app):
    return subprocess.run(['codesign','--verify','--strict','--deep',str(app)],capture_output=True)

def exercise(app, fixed):
    res = app/'Contents/Resources'
    bridge = res/'bridge.py'
    if fixed:
        bridge.write_text(protect_bridge(bridge.read_text()))
        assert protect_bridge(bridge.read_text()) == bridge.read_text()
        assert "if d.get('op')=='feed_move'" in bridge.read_text()
        assert "if d.get('op')=='feed'" in bridge.read_text()
        clear_stage_cache(res)
    else:
        # Installed 0.5.34+ already protects resources. Recreate the legacy fixture.
        marker = 'import sys; sys.dont_write_bytecode = True  # D3PB signed resources'
        bridge.write_text(bridge.read_text().replace(marker, ''))
        (res/'__pycache__').mkdir(exist_ok=True)
        (res/'__pycache__'/('d3pb_show0310.'+sys.implementation.cache_tag+'.pyc')).write_bytes(b'stale')
    subprocess.run(['codesign','--force','--sign','-',str(app)],check=True)
    assert check(app).returncode == 0
    for _ in range(2):
        subprocess.run([sys.executable,'-E','-c',"import runpy; runpy.run_path('bridge.py'); import d3pb_show0310"],cwd=res,check=True)
        result=check(app)
        assert (result.returncode==0)==fixed,result.stderr
    if fixed: assert not (res/'__pycache__').exists()
    print('protected' if fixed else 'legacy',result.returncode)

if __name__=='__main__':
    tree=ast.parse(Path('updates/show0310.py').read_text())
    for fn in tree.body:
        if getattr(fn,'name','') in ('protect_bridge','clear_stage_cache'):
            exec(compile(ast.Module(body=[fn],type_ignores=[]),'helpers','exec'))
    with tempfile.TemporaryDirectory() as tmp:
        for fixed in (False,True):
            app=Path(tmp)/('Test%s.app'%fixed)
            subprocess.run(['ditto','/Applications/D3 Project Builder.app',str(app)],check=True)
            exercise(app,fixed)

def transition(tmp):
    import hashlib, json, os
    from unittest.mock import patch
    sys.path.insert(0,str(Path('updates').resolve()))
    from migrate_0534 import migrate
    app=tmp/'D3 Project Builder.app'
    subprocess.run(['ditto',os.environ.get('D3PB_LEGACY_APP','/Applications/D3 Project Builder.app'),str(app)],check=True)
    res=app/'Contents/Resources'
    editor=tmp/'Library/Application Support/D3 Project Builder/D3_Project_Builder.html'
    editor.parent.mkdir(parents=True)
    shutil.copyfile(res/editor.name,editor)
    py=subprocess.check_output(['git','show','v0.8.0:updates/show0310.py'])
    js=subprocess.check_output(['git','show','v0.8.0:updates/show0310.js'])
    manifest=json.dumps(dict(version='0.8.0',ref='a'*40,jsSha256=hashlib.sha256(js).hexdigest(),
                             pythonSha256=hashlib.sha256(py).hexdigest())).encode()
    def offline(argv,**kwargs):
        assert argv[0]=='/usr/bin/curl'
        return {'app_manifest.json':manifest,'show0310.js':js,'show0310.py':py}[argv[-1].split('?')[0].split('/')[-1]]
    run=subprocess.run
    def fixture_run(argv,**kwargs):
        if argv[0]=='pgrep':
            assert str(tmp) in argv[-1]
            return subprocess.CompletedProcess(argv,1)
        return run(argv,**kwargs)
    with patch('subprocess.run',fixture_run),patch.dict(os.environ,HOME=str(tmp)),patch('subprocess.check_output',offline),patch('builtins.input',return_value='0.8.0'):
        assert Path.home()==tmp
        result=migrate(app)
    assert result['status']=='RESTART_REQUIRED' and all(Path(f).exists() for f in result['backups'])
    assert (res/'d3pb_show0310.py').read_bytes()==py and js in editor.read_bytes()
    for _ in range(2):
        subprocess.run([sys.executable,'-E','-c',"import runpy; runpy.run_path('bridge.py'); import d3pb_show0310 as s; assert s.SHOW_VERSION=='0.8.0'"],cwd=res,check=True)
        assert check(app).returncode==0
    print('Offline 0.5.33 → 0.8.0 migration, backups and signatures OK')

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        transition(Path(tmp).resolve())
