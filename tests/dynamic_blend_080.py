"""Synthetic readback, not a Designer or hardware test."""
import copy,json,ast,pathlib
from types import SimpleNamespace as N
root=pathlib.Path(__file__).resolve().parents[1]
src=(root/'updates/ice_remote_0528.py.txt').read_text()
body=src[src.index("if operation in ('iceBlend0528','calBlend090'):"):]
assert any(isinstance(n,ast.Constant) and isinstance(n.value,str) and body.strip() in n.value for n in ast.walk(ast.parse((root/'updates/show0310.py').read_text())))
def ref(uid,x):return N(uid=uid,name=uid,path=uid,parent='s',world=[x,0,0])
refs=[ref('p1',0),ref('p2',1)]
surface=N(uid='s',name='s',path='s',mesh=N(verts=[N(pos=[0,0,0],texCoord=[0,0])]))
def pj(uid):return N(uid=uid,name=uid,path=uid,screens=[surface],includeOrExclude=1,dseExclude=[],autoSoftEdge=0,pose=[0,2,0],hasStackedProjectors=lambda:False,isStackedProjector=lambda:False)
a,b,c=pj('a'),pj('b'),pj('c');c.screens=[]
stage=N(projectors=[a,b,c])
writes=[]
def save(p):writes.append(p.uid)
def cal(p):
    return dict(uid=p.uid,path=p.path,resolution=[1920,1080],lineups=4,auto=True,required=4,method='auto',position=p.pose[:],rotation=[0,0,0],aim=[0,0,0],throw=1.5,shift=[0,0],screens=['s'],points=[dict(uid=r.uid,poses=1,pixel=[0,0]) for r in refs],snapshot=0,blend=p.autoSoftEdge,blendMode=p.includeOrExclude,blendList=[x.uid for x in p.dseExclude])
def rr(r):return dict(uid=r.uid,parent=r.parent,world=r.world[:])
q=dict(preview=True,points=[dict(name=r.name,world=r.world[:]) for r in refs],jobs=[dict(uid='a',include=['b'],pointUids=['p1']),dict(uid='b',include=['a'],pointUids=['p2'])],modeSource='a',excludeMode=1)
env=dict(operation='iceBlend0528',q=q,st=stage,identity=['test','stage','uid'],ice_screen0528=lambda q:surface,ice_validate_refs0530=lambda *args:dict(position=[0,0,0]),ice_refs0528=lambda:refs,ice_ref_row0528=rr,ice_close0530=lambda x,y:x==y,uid=lambda p:p.uid,key=lambda p:p.name,path=lambda p:p.path,ice_stage_parent0530=lambda *args:True,ice_cal0528=cal,ice_vec0528=lambda v:v,xy=lambda v:v,markDirty=lambda p:None,save=save)
exec('def run():\n'+''.join('    '+x+'\n' for x in body.splitlines()),env)
run=env['run']
preview=run();assert preview['status']=='BLEND_PREVIEW' and len(preview['digest'])==64 and not writes
def apply_payload():
    q.update(preview=False,expectedDigest=preview['digest'],expected=[{k:r[k] for k in ('uid','blend','blendMode','blendList')} for r in preview['before']])
def reject():
    try: run()
    except ValueError: pass
    else: raise AssertionError('unsafe preview applied')
apply_payload();a.pose[0]=1;reject();assert not writes;a.pose[0]=0
q['jobs'][0]['pointUids']=['missing'];reject();assert not writes;q['jobs'][0]['pointUids']=['p1']
q['jobs'][1]['include']=[];reject();assert not writes;q['jobs'][1]['include']=['a']
assert run()['status']=='APPLIED';assert writes==['a','b'];assert c.autoSoftEdge==0
assert a.dseExclude==[c] and b.dseExclude==[c]
assert a.pose==[0,2,0] and b.pose==[0,2,0]
print('Dynamic Blend guard mock OK')
# r34.3 Starter puts d3.Exception in the script namespace. A builtin failure
# during readback/save must still roll back both touched projectors.
for projector in (a,b):
    projector.dseExclude=[];projector.autoSoftEdge=0;projector.includeOrExclude=1
writes.clear()
env['Exception']=type('DesignerException',(Exception,),{})
def fail_second(p):
    writes.append(p.uid)
    if len(writes)==2:raise ValueError('simulated builtin failure')
env['save']=fail_second
assert run()['status']=='BLEND_RESTORED'
assert all(p.autoSoftEdge==0 and not p.dseExclude and p.includeOrExclude==1 for p in (a,b))
print('Designer namespace rollback OK')
