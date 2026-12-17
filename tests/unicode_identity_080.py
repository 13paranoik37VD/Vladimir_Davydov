"""Run the normal remote guard against a Python 2-style byte name."""
import json
import sys
import types
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'updates'))
from show0310 import OLD, unicode_identity_script
name='Тестовая сцена'
stage=types.SimpleNamespace(path='objects/stage/stage 1.apx',uid='stage-uid')
state=types.SimpleNamespace(projectName=name.encode('utf-8'),stage=stage)
header=OLD.split("if operation=='probe':",1)[0]
for req in ([name,stage.path,stage.uid],[name+' 2',stage.path,stage.uid],[name,stage.path,'other']):
    src=unicode_identity_script(header+'\ncheck_identity()\nreturn identity\n')
    src=src.replace('__PAYLOAD__',repr(json.dumps({'op':'verifyRoot','identity':req},ensure_ascii=True)),1)
    env={'state':state}
    exec('def read():\n'+''.join('    '+line+'\n' for line in src.splitlines()),env)
    if req[0]!=name or req[2]!=stage.uid:
        try: env['read']()
        except ValueError as e: assert 'Active project or Stage changed' in str(e)
        else: raise AssertionError('Changed target was accepted')
    else:
        assert env['read']()==req
print('Unicode project passes and changed project/Stage is rejected')
