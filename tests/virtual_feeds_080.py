"""Execute the shipped virtual request against an in-memory Designer fixture."""
import json
import sys
import types
from pathlib import Path
from unittest.mock import patch

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'updates'))
import show0310 as bridge

Obj=types.SimpleNamespace
def vec(x,y):return Obj(x=x,y=y)
def rect(x,y,w,h):return Obj(pos=vec(x,y),size=vec(w,h))

class Feed:
    def __init__(self,path,uid):
        self.path,self.uid=path,uid
        self.feedRects=[]
        self.headConfigs=[]
    def ensureHeadConfig(self,head,size):
        assert head==len(self.headConfigs)
        self.headConfigs.append(Obj(resolution=size))
    def add(self,r):self.feedRects.append(r)
    def saveOnDelete(self):pass
    def moveToTrash(self):del catalog[self.path]

class Machine:pass
class FeedProjection:pass
active=Feed('objects/feedscene/active.apx','active')
active.ensureHeadConfig(0,vec(960,540))
m=Machine();m.uid='m0';m.feed=active
real=Feed('objects/feedscene/manual.apx','manual')
real.ensureHeadConfig(0,vec(1920,1080))
mapping=FeedProjection();mapping.uid='map';mapping.feed_scene=real
catalog={f.path:f for f in (active,real)}
screens=[Obj(path='objects/projector/p%d.apx'%i,uid=str(i),resolution=vec(800,600)) for i in range(22)]
state=Obj(feed=active,projectName='Тест'.encode(),stage=Obj(path='stage',uid='stage-uid',projectors=screens,ledScreens=[],surfaces=[]))
def all_resources(t):
    return [m] if t is Machine else [mapping] if t is FeedProjection else list(catalog.values()) if t is Feed else []
def create(path,t):
    assert t is Feed and path not in catalog
    f=Feed(path,str(len(catalog)+100));catalog[path]=f
    return f
counter=iter(range(10000))
env=dict(state=state,resourceManager=Obj(allResources=all_resources,exists=lambda p:p in catalog,loadOrCreate=create),
         FeedScene=Feed,FeedProjection=FeedProjection,markDirty=lambda o:None,Int2=vec,Rect=rect,
         FeedRect=lambda:Obj(uid=str(next(counter)),mask=None))
def execute(base,script):
    with patch.dict(sys.modules,d3=Obj(Machine=Machine)):
        exec('def read():\n'+''.join('    '+line+'\n' for line in script.splitlines()),env)
        return env['read']()

q=dict(op='virtualFeed080',projectId='project',identity=['Тест','stage','stage-uid'],
       sources=[dict(id='p'+r.uid,uid=r.uid,path=r.path,kind='projector',full=[800,600]) for r in screens],
       servers=[dict(name='Сервер '+str(i+1),heads=[[1920,1080],[2048,1080],[1920,1200],[3840,2160]],tiles=[]) for i in range(6)])
for i in range(22):
    out=min(i,20)
    q['servers'][out//4]['tiles'].append(dict(id='p'+str(i),head=out%4,src=[0,0,800,600],
                                              dst=[800 if i==21 else 0,40,800,600],rotation=i%4,locked=i==21))
def call(**patches):
    return bridge.show0310(dict(q,**patches),lambda d:'offline',lambda b:None,execute)
assert bridge.VIRTUAL_FEEDS_080==(root/'updates/virtual_feeds_080.py.txt').read_text()
preview=call();assert preview['status']=='PREVIEW' and len(catalog)==2
assert sum(len(j['heads']) for j in preview['jobs'])==24
assert sum(len({r['head'] for r in s['tiles']}) for s in q['servers'])==21
active.headConfigs[0].resolution=vec(1280,720)
try:call(stamp=preview['stamp'])
except ValueError as e:assert 'changed since preview' in str(e)
else:raise AssertionError('Stale preview accepted')
assert len(catalog)==2
active.headConfigs[0].resolution=vec(960,540)
result=call(stamp=preview['stamp']);assert result['status']=='CREATED' and len(catalog)==8
after=call();assert after['protectedHash']==preview['protectedHash'] and all(j['uid'] for j in after['jobs'])
assert call(stamp=after['stamp'])['status']=='EXISTING' and len(catalog)==8
f=catalog[after['jobs'][-1]['path']]
assert len(f.feedRects)==2 and f.feedRects[1].rotationIndex==1 and f.feedRects[1].rect.pos.x==800 and f.feedRects[1].lock_sizes
assert m.feed is active and mapping.feed_scene is real and not active.feedRects and not real.feedRects
# Modified snapshots remain separate, preserving the previous revision.
q['servers'][0]['tiles'][0]['dst'][0]=5
next_preview=call()
assert sum(not j['uid'] for j in next_preview['jobs'])==1
assert catalog[after['jobs'][0]['path']].feedRects[0].rect.pos.x==0
old_heads=Feed.ensureHeadConfig
def fail_head(self,head,size):
    if head==1:raise ValueError('Injected write failure')
    return old_heads(self,head,size)
with patch.object(Feed,'ensureHeadConfig',fail_head):
    failed=call(stamp=next_preview['stamp'])
assert failed['status']=='ROLLED_BACK' and len(catalog)==8
assert call()['stamp']==next_preview['stamp']
print('6 detached Feed Scenes / 24 heads / 21 occupied / 22 rects; preview, readback and repeat OK')
