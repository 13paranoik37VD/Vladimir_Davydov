"""One-time macOS transition from 0.5.33 after publication of 0.5.34."""
import hashlib
import json
from pathlib import Path
import plistlib
import subprocess
import sys

sys.dont_write_bytecode = True

def migrate(app):
    resources = app/'Contents/Resources'
    module = resources/'d3pb_show0310.py'
    info = plistlib.loads((app/'Contents/Info.plist').read_bytes())
    if info.get('CFBundleIdentifier')!='local.d3pb.projectbuilder' or info.get('CFBundleShortVersionString')!='0.5.33':
        raise ValueError('Expected D3 Project Builder 0.5.33')
    if any(p.is_symlink() for p in (app,app/'Contents',resources,module)):
        raise ValueError('Unexpected application links')
    manifest = json.loads((resources/'app_manifest.json').read_bytes())
    if manifest['version']!='0.5.33' or hashlib.sha256(module.read_bytes()).hexdigest()!=manifest['pythonSha256']:
        raise ValueError('Installed Bridge differs from 0.5.33')
    sys.path.insert(1,str(resources))
    from show0310 import staged_update
    check=staged_update({'op':'updateCheck'},module,'0.5.33')
    if check['latest']!='0.5.34':
        raise ValueError('Expected published 0.5.34')
    if input('Установить 0.5.34 с резервной копией? Введи 0.5.34 для подтверждения: ').strip()!='0.5.34':
        return
    running=subprocess.run(['pgrep','-f',str(app/'Contents/MacOS/launcher')],capture_output=True)
    if running.returncode!=1:
        raise ValueError('Закрой D3 Project Builder перед обновлением')
    return staged_update({'op':'updateInstall','requireVersion':'0.5.34','expected':check['sha256']},module,'0.5.33')

if __name__=='__main__':
    print(migrate(Path('/Applications/D3 Project Builder.app')))
