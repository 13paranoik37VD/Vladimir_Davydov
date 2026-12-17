"""Use the actual projector target handler with a Stage root and nested objects."""
import ast
from pathlib import Path
from types import SimpleNamespace as N
module=ast.parse(Path('updates/show0310.py').read_text())
remote=next(n.value.right.value for n in module.body if isinstance(n,ast.Assign) and getattr(n.targets[0],'id',None)=='REMOTE')
start=remote.index('def ice_stage_parent0530')
check=remote[start:remote.index('def ice_validate_refs0530',start)]
code=remote[remote.index("if operation=='projectorTargets058':"):]
code=code[:code.index('    def assign058')]
class Screen: path='objects/screen2/s.apx'
s=Screen()
p=N(path='objects/projector/p.apx',uid='p',screens=[s],hasStackedProjectors=lambda:False,isStackedProjector=lambda:False)
st=N(path='objects/stage/main.apx',uid='stage',projectors=[p],displays=[s])
q=dict(path=p.path,uid=p.uid,old=[s.path],desired=[s.path])
env=dict(st=st,q=q,uid=lambda o:o.uid,path=lambda o:o.path,Screen2=Screen,operation='projectorTargets058',ice_cal_locked0528=lambda o:False)
exec(check+'\ndef run():\n'+''.join('    '+x+'\n' for x in code.splitlines()),env)
for parent in [None,st]:
    p.parent=parent
    assert env['run']()['status']=='EXISTING'
for parent in [N(uid='other',path=st.path),N(uid='stage',path='objects/group.apx'),st]:
    p.parent=parent
    p.isStackedProjector=lambda:parent is st
    try:env['run']()
    except ValueError as e:assert 'Parented/stacked' in str(e)
    else:raise AssertionError('unsafe parent or stack')
print('Stage root, nested, stack OK')
