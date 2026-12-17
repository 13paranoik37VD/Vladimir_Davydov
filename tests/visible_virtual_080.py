"""Model validation for append-only virtual Heads with GUI protection."""
import runpy
from pathlib import Path
from unittest.mock import patch

fixture=runpy.run_path(str(Path(__file__).with_name('virtual_feeds_080.py')))
Obj=fixture['Obj']; Feed=fixture['Feed']; active=fixture['active']; m=fixture['m']
env=fixture['env']; call=fixture['call']; vec=fixture['vec']
q=fixture['q']
q['op']='visibleVirtual080'
active.headConfigs[0].uid='gui'
active.headConfigs[0].name="GUI"
active.headConfigs[0].matrixOutputs=''
base_gui=vars(active.headConfigs[0]).copy()
m.isGuiVisible=m.hasDedicatedGui=True
m.path="objects/machine/solo.apx"
outputs=[Obj(mode='GUI native')]
vfcs=[Obj(slot=-1)]
m.findDisplayAdapterList=lambda:Obj(allOutputs=lambda:outputs,allVfcs=lambda:vfcs)
env['d3NetManager']=Obj(localMachine=m)
outputs.append(Obj(mode='External monitor'))
assert call()['status']=='VISIBLE_UNAVAILABLE' and len(active.headConfigs)==1
outputs.pop()
vfcs.append(Obj(slot=0))
assert call()['status']=='VISIBLE_UNAVAILABLE' and len(active.headConfigs)==1
vfcs.pop()
old=Feed.ensureHeadConfig
def make_head(self,n,size):
    old(self,n,size)
    h=self.headConfigs[n]
    h.uid='head-'+str(n)
    h.matrixOutputs=''
    return h
def remove_head(self,n):
    assert n==len(self.headConfigs)-1 and n>0
    self.headConfigs.pop()
def remove_rect(self,r):self.feedRects.remove(r)
with patch.object(Feed,'ensureHeadConfig',make_head),patch.object(Feed,'removeHeadConfig',remove_head,create=True),patch.object(Feed,'remove',remove_rect,create=True):
    preview=call()
    assert preview['status']=='VISIBLE_PREVIEW' and preview['heads'][0]['head']==1,preview
    def fail_after_one(self,n,size):
        if n==2:raise ValueError('Injected write failure')
        return make_head(self,n,size)
    with patch.object(Feed,'ensureHeadConfig',fail_after_one):
        result=call(stamp=preview['stamp'])
    assert result['status']=='ROLLED_BACK' and len(active.headConfigs)==1 and not active.feedRects,result
    assert vars(active.headConfigs[0])==base_gui
    result=call(stamp=preview['stamp'])
    assert result['status']=='VISIBLE_CREATED' and result['created']==list(range(1,25))
    assert len(active.feedRects)==22 and all(r.head>0 for r in active.feedRects)
    assert vars(active.headConfigs[0])==base_gui
    assert call(stamp=call()['stamp'])['status']=='VISIBLE_EXISTING'
print('GUI preservation, external-output rejection, append-only transfer, repeat and rollback OK')
