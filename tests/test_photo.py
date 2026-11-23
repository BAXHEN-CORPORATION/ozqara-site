import hashlib,io,json,subprocess,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'integrations'/'vila'))
from app import App
from domain import FIELDS
from files import FileService
from test_intake import FakeTelegram
from telegram import IntakeTelegram
from PIL import Image

class PhotoBridgeTest(unittest.TestCase):
    def test_photo_requires_valid_current_permission_and_generates_clean_derivative(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);app=App(root,{});case=app.store.create({'name':'Ensaio fictício','edition':'ENSAIO','locale':'fr','sandbox':True,'minPhotos':1,'privacyNotice':'Avis fictif pour un essai logiciel.'})
            channel=IntakeTelegram(app.store,FakeTelegram());channel.bind(case['id'],'-10090001','10',[])
            for field in FIELDS:
                with app.store.db() as db:app.store.answer(db,app.store.case(db,case['id']),field,'Donnée fictive de démonstration.','10',{'test':True})
            image=Image.new('RGB',(1500,1800),(111,38,61));raw=io.BytesIO();image.save(raw,'JPEG')
            material=FileService(app.store,lambda _: {'state':'clean','tool':'UNIT-TEST-MOCK'}).ingest(case['id'],'synthetic-test.jpg',raw.getvalue(),{'actor':'10'},{'author':'Synthetic test fixture','subjects':'No real person','context':'Software test','origin':'Pillow synthetic image','rights':'Created for test'})
            self.assertEqual(material['status'],'usable')
            for purpose in ['privacy','text','photo']:
                with app.store.db() as db:
                    current=app.store.case(db,case['id']);challenge=app.store.challenge(db,current,purpose)
                    self.assertNotIn('Conjunto / material',db.execute('SELECT wording FROM challenges WHERE id=?',(challenge,)).fetchone()['wording'])
                    app.store.decide(db,current,challenge,True,'10',{'test':True})
            with app.store.db() as db:app.store.submit(db,app.store.case(db,case['id']),'10',{'test':True})
            script=Path(__file__).resolve().parents[1]/'integrations'/'vila_bridge.py'
            response=subprocess.run([sys.executable,'-X','utf8',str(script)],input=json.dumps({'root':str(root),'action':'photo','data':{'id':case['id'],'material':material['id']}}),text=True,capture_output=True,encoding='utf-8')
            self.assertEqual(response.returncode,0,response.stdout+response.stderr);result=json.loads(response.stdout);target=root/'site-photos'/result['file']
            self.assertEqual(hashlib.sha256(target.read_bytes()).hexdigest(),result['sha256'])
            with Image.open(target) as preview:self.assertEqual(len(preview.getexif()),0)

if __name__=='__main__':unittest.main()
