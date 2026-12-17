"""Offline execution of the actual Designer scripts with fake resources."""
import json, sys, unittest
from pathlib import Path
from types import SimpleNamespace as Obj
from unittest.mock import patch

sys.path[:0]=[str(Path('updates').resolve()),'/Applications/D3 Project Builder.app/Contents/Resources']
import show0310 as bridge

def rect(x,y,w,h):
    return Obj(pos=Obj(x=x,y=y),size=Obj(x=w,y=h))

class Feeds(unittest.TestCase):
    def setUp(self):
        size=Obj(x=1920,y=1080)
        self.pj=Obj(path='objects/projector/pj.apx',resolution=size,uid='pj1')
        stage=Obj(uid='s',path='stage',ledScreens=[],surfaces=[],projectors=[self.pj])
        self.feed=Obj(uid='f',path='objects/feedscene/f.apx',feedRects=[],
                      headConfigs=[Obj(name=n,resolution=size) for n in ('GUI','A','B')],saveOnDelete=lambda:None)
        machine=Obj(hostname='Mac1',uid='m',feed=self.feed,role='test')
        self.d3=Obj(Machine=object())
        self.env=dict(state=Obj(stage=stage,projectName='demo',feed=self.feed),
                      resourceManager=Obj(allResources=lambda cls:[machine] if cls is self.d3.Machine else []),
                      FeedProjection=object(),markDirty=lambda f:None,Rect=rect)
        self.q=dict(op='feed058',identity=['demo','stage','s'],feedUid='f',feedPath=self.feed.path,
                    machineUid='m',headResolution=[1920,1080],preview=True,sync=True,
                    tiles=[dict(name='pj',head=1,headSize=[1920,1080],full=[1920,1080],
                                src=[0,0,1920,1080],dst=[0,0,1920,1080])])
    def execute(self,base,script):
        with patch.dict(sys.modules,d3=self.d3):
            exec('def userScript():\n'+''.join('    '+x+'\n' for x in script.splitlines()),self.env)
            return self.env['userScript']()
    def call(self):
        return self.execute(None,bridge.REMOTE.replace('__PAYLOAD__',repr(json.dumps(bridge.validate(self.q))),1))
    def test_inventory(self):
        r=bridge.show0310({'op':'feedInventory0534'},lambda d:None,self.fail,self.execute)
        self.assertEqual(r['machines'][0]['feed']['heads'][0]['resolution'],[1920,1080])
        self.assertEqual(self.feed.feedRects,[])
    def test_preview(self):
        r=self.call()
        self.assertEqual(r['diff'][0]['action'],'create')
        self.q.update(preview=False,previewStamp=r['stamp'],externalVerified=True,externalHeads=[1],batch='test',verifiedHeads=[[n,[1920,1080]] for n in ('GUI','A','B')])
        row=Obj(referenceDisplay=self.pj,head=1,lock_sizes=False,rect=rect(0,0,1920,1080),screenRect=rect(0,0,1920,1080),rotationIndex=0,uid='r')
        self.feed.feedRects.append(row)
        with self.assertRaisesRegex(ValueError,'changed since preview'):self.call()
        self.q['preview']=True
        r=self.call()
        self.assertEqual(r['diff'][0]['action'],'unchanged')
        self.q.update(preview=False,previewStamp=r['stamp'],externalVerified=True,externalHeads=[1],batch='test',verifiedHeads=[[n,[1920,1080]] for n in ('GUI','A','B')])
        self.assertEqual(self.call()['reused'],1)
        self.assertEqual(len(self.feed.feedRects),1)
        self.q['preview']=True
        row.head=2
        self.assertEqual(self.call()['diff'][0]['action'],'update')
        row.head=1
        row.referenceDisplay=Obj(uid='other',path='objects/ledscreen/other.apx')
        with self.assertRaisesRegex(ValueError,'Unrelated'):self.call()
        self.q['identity'][2]='other'
        with self.assertRaisesRegex(ValueError,'Stage changed'):self.call()
    def test_strict_defaults(self):
        for delta in [dict(op='feed050'),dict(createHeads=True),dict(machineUid=''),
                      dict(tiles=[dict(self.q['tiles'][0],head=0)]),dict(preview=False,previewStamp='1'*64)]:
            with self.assertRaises((ValueError,KeyError)):bridge.validate(dict(self.q,**delta))
        self.feed.headConfigs=self.feed.headConfigs[:1]
        with self.assertRaisesRegex(ValueError,'missing head'):self.call()

    def test_journal(self):
        import os,tempfile
        self.feed.add=self.feed.feedRects.append
        self.feed.remove=self.feed.feedRects.remove
        self.env['FeedRect']=lambda:Obj(uid='created')
        def send(q):
            return bridge.show0310(q,lambda d:'offline',lambda b:None,self.execute)
        undo=dict(op='feedUndo0534',identity=self.q['identity'],preview=True)
        with tempfile.TemporaryDirectory() as home,patch.dict(os.environ,HOME=home):
            check=send(self.q)
            self.assertEqual(check['status'],'FEED_PREVIEW',check)
            verified=[[n,[1920,1080]] for n in ('GUI','A','B')]
            apply=dict(self.q,preview=False,previewStamp=check['stamp'],externalVerified=True,externalHeads=[1],
                       batch='mixed',verifiedHeads=verified)
            self.assertEqual(send(dict(apply,verifiedHeads=verified[:-1]))['status'],'ERROR')
            self.assertFalse(self.feed.feedRects)
            result=send(apply)
            self.assertEqual(result['status'],'APPLIED',result)
            self.assertEqual(len(self.feed.feedRects),1)
            row=self.feed.feedRects[0]
            self.assertEqual(send(undo)['status'],'UNDO_READY')
            restore=dict(undo,preview=False,batch='mixed',confirmUndo=True)
            row.head=2
            self.assertEqual(send(restore)['status'],'ERROR')
            self.assertEqual(self.feed.feedRects,[row])
            row.head=1
            self.assertEqual(send(dict(restore,identity=['demo','stage','different']))['status'],'ERROR')
            self.assertEqual(send(dict(restore,confirmUndo=False))['status'],'ERROR')
            self.assertEqual(send(restore)['status'],'RESTORED')
            self.assertFalse(self.feed.feedRects)
            self.assertEqual(send(restore)['status'],'ERROR')
            row.head=2
            self.feed.feedRects.append(row)
            active=dict(apply,batch='move',externalHeads=[1,2],previewStamp=send(self.q)['stamp'])
            self.assertEqual(send(active)['status'],'APPLIED')
            self.assertEqual(row.head,1)
            self.assertEqual(send(dict(restore,batch='move'))['status'],'RESTORED')
            self.assertEqual(row.head,2)
            self.assertEqual(len(self.feed.headConfigs),3)

    def test_group_recovery(self):
        import os,tempfile,copy
        from itertools import count
        second=copy.deepcopy(self.feed)
        second.uid='f2'
        second.path='objects/feedscene/f2.apx'
        ms=[Obj(uid='m',feed=self.feed),Obj(uid='m2',feed=second)]
        self.env['resourceManager'].allResources=lambda cls:ms if cls is self.d3.Machine else []
        ids=count()
        self.env['FeedRect']=lambda:Obj(uid=str(next(ids)))
        def send(q):
            return bridge.show0310(q,lambda d:'offline',lambda b:None,self.execute)
        undo=dict(op='feedUndo0534',identity=self.q['identity'],preview=False,confirmUndo=True,batch='group')
        with tempfile.TemporaryDirectory() as home,patch.dict(os.environ,HOME=home):
            for m in ms:
                f=m.feed
                f.add=f.feedRects.append
                f.remove=f.feedRects.remove
                q=dict(self.q,machineUid=m.uid,feedUid=f.uid,feedPath=f.path)
                preview=send(q)
                verified=[[n,[1920,1080]] for n in ('GUI','A','B')]
                apply=dict(q,preview=False,externalVerified=True,externalHeads=[1],verifiedHeads=verified,
                           batch='group',previewStamp=preview['stamp'])
                self.assertEqual(send(apply)['status'],'APPLIED')
            self.feed.headConfigs[1].name='GUI'
            self.assertEqual(send(undo)['status'],'ERROR')
            self.assertEqual([len(x.feed.feedRects) for x in ms],[1,1])
            self.feed.headConfigs[1].name='A'
            self.assertEqual(send(undo)['status'],'RESTORED')
            self.assertEqual([len(x.feed.feedRects) for x in ms],[0,0])

    def test_physical_detection_and_rotation(self):
        machine=self.env['resourceManager'].allResources(self.d3.Machine)[0]
        self.env['d3NetManager']=Obj(localMachine=machine)
        machine.path='objects/machine/local.apx'
        machine.hasDedicatedGui=True
        machine.isGuiVisible=True
        modes=['2560x1600@240.00','800x600@60.00']
        machine.findDisplayAdapterList=lambda:Obj(allVfcs=lambda:[],allOutputs=lambda:[Obj(mode=m) for m in modes])
        self.feed.headConfigs=[self.feed.headConfigs[0],Obj(name='',resolution=Obj(x=800,y=600))]
        self.pj.resolution=Obj(x=300,y=200)
        report=bridge.show0310(dict(op='inventory058',identity=self.q['identity']),lambda d:None,lambda b:None,self.execute)
        self.assertEqual(report['machines'][0]['physical']['outputs'][0]['head'],1)
        self.q.update(deviceCheck=True,tiles=[dict(name='pj',head=1,full=[300,200],headSize=[800,600],
                           src=[5,4,50,40],dst=[20,30,40,50],rotation=1)])
        check=self.call()
        self.assertEqual(check['diff'][0]['action'],'create')
        self.feed.feedRects.append(Obj(referenceDisplay=self.pj,head=1,lock_sizes=False,
                                     rect=rect(20,30,40,50),screenRect=rect(5,4,50,40),rotationIndex=1,uid='r'))
        self.assertEqual(self.call()['diff'][0]['action'],'unchanged')
        self.q['tiles'][0].update(rotation=2,dst=[20,30,50,40])
        self.assertEqual(self.call()['diff'][0]['action'],'update')
        modes.pop()
        with self.assertRaisesRegex(ValueError,'Cannot confirm physical outputs'):self.call()

    def test_solo(self):
        def blocked(base):raise ValueError('Solo required')
        result=bridge.show0310(self.q,lambda d:None,blocked,self.fail)
        self.assertEqual((result['status'],result['phase'],result['message']),('ERROR','solo','Solo required'))

if __name__=='__main__':unittest.main()
