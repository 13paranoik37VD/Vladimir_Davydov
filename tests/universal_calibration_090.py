"""Exercise the embedded Designer script and QuickCal protocol without a live write."""
import json
from pathlib import Path
import sys
from types import SimpleNamespace as Record
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path('updates').resolve()))
import show0310 as bridge


def vec(x,y,z):
    return Record(x=x,y=y,z=z)


class UniversalCalibration(unittest.TestCase):
    def setUp(self):
        target=Record(uid='wall',path='objects/screen2/wall.apx',world=Record(transform=lambda v:vec(2*v.x+10,2*v.y,2*v.z)))
        projector=Record(uid='projector',path='objects/projector/pj.apx',screens=[target])
        self.references=[]
        stage=Record(uid='stage',path='stage',ledScreens=[],surfaces=[target],projectors=[projector],
                     stageReferencePoints=Record(allPoints=lambda:self.references),
                     addReferencePoint=self.references.append,saveOnDelete=lambda:None)

        class Point:
            uid='reference'
            @property
            def worldPos(point):
                return point.trueParent.world.transform(point.offset)
            def isInUse(point):
                return False
            def saveOnDelete(point):
                pass

        def create(path,cls):
            point=cls();point.path=path
            return point
        self.d3=Record(ReferencePoint=Point)
        self.env=dict(state=Record(stage=stage,projectName='Room'),Vec=vec,markDirty=lambda _:None,
                      resourceManager=Record(exists=lambda _:False,loadOrCreate=create))
        self.q=dict(op='calRefs090',identity=['Room','stage','stage'],points=[dict(name='d3pbq_'+'a'*24,world=[12,2,0])],
                    surface=dict(uid=target.uid,path=target.path),projectors=[dict(uid=projector.uid,path=projector.path)])

    def send(self,**changes):
        request=bridge.validate(dict(self.q,**changes))
        script=bridge.REMOTE.replace('__PAYLOAD__',repr(json.dumps(request)),1)
        with patch.dict(sys.modules,d3=self.d3):
            exec('def userScript():\n'+''.join('    '+x+'\n' for x in script.splitlines()),self.env)
            return self.env['userScript']()

    def test_preview_write_readback_repeat(self):
        preview=self.send()
        self.assertEqual(preview['status'],'REFS_PREVIEW')
        self.assertFalse(self.references)
        result=self.send(stamp=preview['stamp'])
        self.assertEqual(result['references'][0]['world'],[12,2,0])
        self.assertEqual(result['references'][0]['parent'],'wall')
        self.assertEqual(self.references[0].offset,vec(1,1,0))
        repeat=self.send()
        self.assertEqual(repeat['create'],[])
        self.assertEqual(repeat['existing'],result['references'])
        with self.assertRaisesRegex(ValueError,'Existing reference differs'):
            self.send(points=[dict(self.q['points'][0],world=[11,2,0])])

    def test_editor_requires_external_output(self):
        p=self.env['state'].stage.projectors[0]
        p.config=object()
        calls=[]
        self.d3.state=Record(activeEditorMan=Record(sendActiveGuiEditor=lambda config,mode:calls.append((config,mode))))
        feed=Record(uid='feed',headConfigs=[Record(name='GUI',resolution=Record(x=1920,y=1080)),
                                           Record(name='',resolution=Record(x=800,y=600))],
                    feedRects=[Record(referenceDisplay=p,head=0)])
        self.env['state'].feed=feed
        m=Record(uid='machine',feed=feed,hasDedicatedGui=True,isGuiVisible=True,
                 findDisplayAdapterList=lambda:Record(allOutputs=lambda:[Record(mode='1920x1080@60'),Record(mode='800x600@60')],
                                                      allVfcs=lambda:[]))
        self.env['d3NetManager']=Record(localMachine=m)
        op=dict(op='calEditor090',projector=self.q['projectors'][0],open=True,confirm=True)
        with self.assertRaisesRegex(ValueError,'confirmed external outputs'):
            self.send(**op)
        self.assertFalse(calls)
        feed.feedRects[0].head=1
        self.assertEqual(self.send(**op)['status'],'EDITOR_REQUESTED')
        self.assertEqual(self.send(**dict(op,open=False))['status'],'EDITOR_REQUESTED')
        self.assertEqual(calls,[(p.config,True),(p.config,False)])

    def test_quickcal_confirmed_pixel(self):
        identity=self.q['identity']
        fake=dict(status='LINEUP_TARGET',identity=identity,
                  projector=dict(uid='projector',name='pj',points=[dict(uid='reference',poses=1,pixel=[20,30])]),
                  reference=dict(uid='reference',name='point'))
        with patch.object(bridge,'smart_http') as post:
            self.assertEqual(bridge.lineup090('offline',dict(identity=identity,pixel=[20,30]),fake,lambda:fake)['pixel'],[20,30])
            self.assertEqual(post.call_args.args[1],'/api/session/quickcal/lineupcurrentpose')
            self.assertEqual(post.call_args.kwargs['payload']['position'],dict(x=20,y=30))
            with self.assertRaisesRegex(ValueError,'pixel readback differs'):
                bridge.lineup090('offline',dict(identity=identity,pixel=[24,30]),fake,lambda:fake)


if __name__=='__main__':
    unittest.main()
