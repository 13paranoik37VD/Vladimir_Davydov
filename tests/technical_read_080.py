"""Read-only Python contract on synthetic Designer objects; run with Python 3.
No Designer, network, resource save or hardware operations.
"""
import json
import pathlib
import sys
import types
from types import SimpleNamespace as N
root=pathlib.Path(__file__).resolve().parents[1]
body=(root/'updates/technical_read_080.py.txt').read_text()
line=next(x for x in (root/'updates/show0310.py').read_text().splitlines() if x.startswith('TECHNICAL_READ_080 = '))
assert json.loads(line[line.index('+"')+1:]).strip()==body.strip()
assert 'math.isfinite' not in body
class Projection: pass
class FeedProjection(Projection): pass
class Machine: pass
def v(x,y,z=None):return N(x=x,y=y,**({} if z is None else {'z':z}))
def rect(x,y,w,h):return N(pos=v(x,y),size=v(w,h))
def resource(uid,name,**kw):return N(uid=uid,path='objects/'+uid+'.apx',name=name,**kw)
led=resource('led','LED',resolution=v(1920,1080),offset=v(0,1,0),rotation=v(0,0,0),scale=v(2,1,1),parent=None,world=N(transform=lambda a:a),mesh=N(verts=[N(pos=v(0,0,0),texCoord=v(0,0)),N(pos=v(1,0,0),texCoord=v(1,0)),N(pos=v(1,1,0),texCoord=v(1,1))],triangles=[N(indices=[0,1,2])]))
r=resource('rect','',head=1,rotationIndex=0,rect=rect(0,0,1920,1080),screenRect=rect(0,0,1,1),referenceDisplay=led,lock_sizes=False,mask=None,contentMode=0)
r.outputRect=lambda:r.rect
feed=resource('feed','Feed',headConfigs=[N(name='GUI',resolution=v(1280,720)),N(name='Output',resolution=v(1920,1080))],feedRects=[r])
mapping=FeedProjection();mapping.__dict__.update(vars(resource('map','Mapping',resolution=v(1920,1080),screens=[led],mask=None,mode=0,filtering=0,clipOutsideRegion=False,feed_scene=feed)))
machine=Machine();machine.__dict__.update(vars(resource('m','Machine',hostname='test',role='director',feed=feed)))
st=N(path='stage',uid='stage_uid',ledScreens=[led],surfaces=[],projectors=[])
state=N(projectName='fixture',stage=st,feed=feed)
d3=types.ModuleType('d3');d3.Projection=Projection;d3.Machine=Machine
sys.modules['d3']=d3
def all_resources(t):
    return [mapping] if t in (Projection,FeedProjection) else [machine] if t is Machine else []
env=dict(Exception=type('DesignerException',(Exception,),{}),check_identity=lambda:None,uid=lambda o:o.uid,path=lambda o:o.path,st=st,state=state,q={'identity':['fixture','stage','stage_uid']},FeedProjection=FeedProjection,resourceManager=N(allResources=all_resources))
exec(compile('def read():\n'+''.join('    '+x+'\n' for x in body.splitlines()),'technical_read_080','exec'),env)
a=env['read']()
assert a['status']=='OK',a['errors']
assert a['stage'][0]['mesh']['triangleCount']==1
assert a['stage'][0]['mesh']['faces']==[[0,1,2]]
assert a['stage'][0]['mesh']['vertices'][1]['world']==[1,0,0]
led.mesh.triangles=[object()]
partial=env['read']()
assert partial['status']=='PARTIAL' and partial['stage'][0]['mesh']['topology']=='NOT_READ'
led.mesh.triangles=[N(indices=[0,1,2])]
assert a['mappings'][0]['kind']=='FeedProjection'
assert a['machines'][0]['feed']['rects'][0]['rect']==[0,0,1920,1080]
assert a['machines'][0]['feed']['rects'][0]['screenRect']==[0,0,1,1]
assert a['machines'][0]['feed']['rects'][0]['sourceUid']=='led'
assert all(k not in a for k in ('media','timeline','tracks','clips','audio','video'))
# Starter 34.3 exposes an opaque Triangle and a named rectangle primitive.
led.mesh=N(path='objects/mesh/rectangle.apx',verts=[N(pos=v(x,y,0),texCoord=v(x+.5,.5-y)) for x in (-.5,.5) for y in (-.5,.5)],triangles=[object(),object()])
led.name='LED.apx'
native=env['read']()
assert native['stage'][0]['name']=='LED'
assert native['stage'][0]['mesh']['topology']=='NATIVE_RECTANGLE'
assert 'faces' not in native['stage'][0]['mesh']
led.mesh.path='objects/mesh/custom.apx'
assert env['read']()['status']=='PARTIAL'
env['q']['identity']=['wrong','stage','stage_uid']
try:
    env['read']()
except ValueError: pass
else: raise AssertionError('Identity mismatch accepted')
print('Technical read Python mock OK')

# Expanded OBJ corners, V conversion, independent indices and rejection paths.
import tempfile
env['q']['identity'][0]='fixture'
with tempfile.TemporaryDirectory() as tmp:
    d3.paths=N(appProjectDirectory=tmp)
    folder=pathlib.Path(tmp)/'fixture'/'objects'/'Mesh'
    folder.mkdir(parents=True)
    file=folder/'mesh.obj'
    raw=b'v 0 0 0\nv 1 0 0\nv 0 1 0\nvt 0 0\nvt 0 1\nvt 1 1\nf 1/2 2/3 3/1\n'
    led.mesh=N(path='objects/Mesh/mesh.obj',verts=[N(pos=v(x,y,0),texCoord=v(x,y)) for x,y in [(0,0),(1,0),(0,1)]],triangles=[object()],flip_U=0,flip_V=0,swap_U_V=0,extFileSize=len(raw))
    file.write_bytes(raw)
    verified=env['read']()['stage'][0]['mesh']
    assert verified['topology']=='VERIFIED_OBJ' and verified['faces']==[[0,1,2]]
    for bad in (raw.replace(b'1/2',b'1/1'),raw.replace(b'v 1',b'v 2'),raw.replace(b'2/3',b'2/9'),raw[:-5]):
        file.write_bytes(bad)
        rejected=env['read']()
        assert rejected['status']=='PARTIAL' and 'faces' not in rejected['stage'][0]['mesh']
    file.unlink()
    assert env['read']()['status']=='PARTIAL'
    led.mesh.path='objects/Mesh/../mesh.obj'
    assert env['read']()['status']=='PARTIAL'
