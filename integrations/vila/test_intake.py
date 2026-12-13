import hashlib,io,json,tempfile,threading,time,unittest,zipfile
from pathlib import Path
from app import App,Handler
from http.server import ThreadingHTTPServer
from domain import FIELDS,LOCALES
from files import FileService
from telegram import IntakeTelegram
from operations import Operations

class FakeTelegram:
    def __init__(self):self.calls=[];self.count=2;self.id=100;self.fail=False
    def call(self,method,payload=None,**kw):
        self.calls.append((method,payload))
        if method=='getChat':return {'id':-10090001,'type':'supergroup'}
        if method=='getMe':return {'id':9000}
        if method=='getChatMemberCount':return self.count
        if method=='getChatMember':return {'status':'administrator' if payload['user_id']==9000 else 'creator'}
        if self.fail:raise TimeoutError()
        self.id+=1;return {'message_id':self.id}

class IntakeTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.app=App(Path(self.temp.name),{});self.store=self.app.store;self.client=FakeTelegram();self.channel=IntakeTelegram(self.store,self.client);self.app.channel=self.channel;self.seq=1000
        self.case=self.store.create({'name':'Pessoa fictícia','edition':'ENSAIO','locale':'fr','sandbox':True,'minPhotos':0,'privacyNotice':'Avis de confidentialité fictif pour essai.'})
        self.id=self.case['id'];self.channel.bind(self.id,'-10090001','10',[])
    def tearDown(self):self.temp.cleanup()
    def message(self,text,user=10,edited=False):
        self.seq+=1;return {'update_id':self.seq,'edited_message' if edited else 'message':{'message_id':self.seq,'chat':{'id':-10090001},'from':{'id':user},'text':text}}
    def ingest(self,event):self.channel.receive(event);self.channel.process()
    def consent(self,purpose,decision=True,user='10'):
        with self.store.db() as db:
            case=self.store.case(db,self.id);token=self.store.challenge(db,case,purpose);self.store.decide(db,case,token,decision,user,{'test':True})
        return token
    def fill(self):
        for field in FIELDS:self.ingest(self.message('/answer '+field+' fictional '+field))
    def test_entire_collection_requires_exact_explicit_person_and_versioned_permissions(self):
        self.fill();self.consent('privacy');self.consent('text')
        with self.store.db() as db:
            case=self.store.case(db,self.id);self.assertFalse(self.store.blockers(db,case))
            with self.assertRaises(ValueError):self.store.submit(db,case,'11',{})
            receipt=self.store.submit(db,case,'10',{'callback':'demo'})
            self.assertFalse(receipt['editorialApproval']);self.assertTrue(receipt['sandbox'])
        self.assertEqual(self.store.detail(self.id)['state'],'captured')
    def test_external_internal_commands_unknown_actor_and_secrets_have_no_authority(self):
        for event in [self.message('/missao run shell'),self.message('/answer identity wrong',user=99),self.message('password='+('X'*20))]:self.ingest(event)
        self.assertFalse(self.store.detail(self.id)['answers'])
        with self.store.db() as db:
            self.assertEqual(db.execute('SELECT count(*) FROM jobs').fetchone()[0],0)
            self.assertNotIn('X'*20,str([dict(r) for r in db.execute('SELECT * FROM inbox')]))
    def test_replay_and_edited_answers_preserve_versions_instead_of_overwriting(self):
        self.ingest(self.message('/answer area Technology'));self.ingest(self.message('/answer topics Software'))
        event=self.message('/answer story first');self.ingest(event);self.ingest(event);self.ingest(self.message('/answer story second',edited=True))
        self.assertEqual(self.store.detail(self.id)['answers']['story']['text'],'second')
        with self.store.db() as db:self.assertEqual(db.execute("SELECT count(*) FROM answers WHERE field='story'").fetchone()[0],2)
    def test_content_change_invalidates_dependent_but_not_privacy_consent(self):
        self.fill();self.consent('privacy');self.consent('text');self.ingest(self.message('/answer story changed'))
        blockers=self.store.detail(self.id)['blockers'];self.assertIn('consent:text',blockers);self.assertNotIn('consent:privacy',blockers)
    def test_optional_refusal_does_not_block_text_and_cannot_accept_another_contact(self):
        self.fill();self.consent('privacy');self.consent('text');self.consent('publicity',False)
        with self.store.db() as db:
            case=self.store.case(db,self.id);self.assertFalse(self.store.blockers(db,case))
            token=self.store.challenge(db,case,'contact','contact-a');self.store.decide(db,case,token,True,'10',{})
            self.assertTrue(self.store.consent_ok(db,case,'contact','contact-a'));self.assertFalse(self.store.consent_ok(db,case,'contact','contact-b'))
    def test_outgoing_membership_guard_and_uncertain_sends_never_repeat(self):
        self.client.count=3;self.assertFalse(self.channel.flush());self.client.count=2;self.client.fail=True;self.channel.flush();self.client.fail=False
        with self.store.db() as db:pending=db.execute("SELECT count(*) FROM outbox WHERE status='pending'").fetchone()[0]
        self.assertEqual(pending,0);self.assertFalse(self.channel.flush())
        sends=[c for c in self.client.calls if c[0]=='sendMessage'];self.assertEqual(len(sends),1)
    def test_export_escapes_untrusted_html_and_backup_restores_database_and_files(self):
        self.ingest(self.message('/answer area Technology'));self.ingest(self.message('/answer topics Software'))
        self.ingest(self.message('/answer story <script>alert(1)</script>'))
        ops=Operations(self.store,self.channel,self.app.files);r=ops.export(self.id);text=(Path(r['path'])/'conversation.html').read_text(encoding='utf-8')
        self.assertNotIn('<script>',text);self.assertIn('&lt;script&gt;',text);backup=ops.backup();self.assertTrue(backup['restored'])
    def test_no_payment_no_case_unless_explicit_sandbox_and_languages_are_complete(self):
        with self.assertRaises(ValueError):self.store.create({'name':'test','edition':'test'})
        for locale in ['pt','en','fr']:self.assertEqual(set(LOCALES[locale]),set(LOCALES['pt']))
    def test_participant_profile_is_requested_before_story_and_cannot_be_bypassed(self):
        self.ingest(self.message('/answer story Too early'))
        self.assertNotIn('story',self.store.detail(self.id)['answers'])
        self.ingest(self.message('Nom fictif'))
        with self.store.db() as db:
            case=self.store.case(db,self.id)
            self.assertEqual(self.store.next_question(db,case),'area')
        self.ingest(self.message('Technologie'))
        with self.store.db() as db:self.assertEqual(self.store.next_question(db,self.store.case(db,self.id)),'topics')
        self.ingest(self.message('Logiciel, Reconversion'))
        with self.store.db() as db:self.assertEqual(self.store.next_question(db,self.store.case(db,self.id)),'role')
        self.ingest(self.message('/answer story A story after the profile'))
        self.assertIn('story',self.store.detail(self.id)['answers'])
        with self.store.db() as db:
            messages=[json.loads(r['payload']).get('text','') for r in db.execute('SELECT payload FROM outbox')]
        self.assertIn(LOCALES['fr']['area'],messages);self.assertIn(LOCALES['fr']['topics'],messages)
    def test_profile_validation_and_legacy_collection_compatibility(self):
        with self.store.db() as db:
            case=self.store.case(db,self.id)
            for field,body in [('area','X'),('area','X'*101),('topics','X'),('topics',','.join('topic'+str(i) for i in range(13)))]:
                with self.assertRaises(ValueError):self.store.answer(db,case,field,body,'10',{})
            cfg=json.loads(case['config']);cfg.pop('profileRequired')
            db.execute('UPDATE cases SET config=? WHERE id=?',(json.dumps(cfg),self.id))
            case=self.store.case(db,self.id)
            self.assertNotIn('area',self.store.required_fields(case))
            self.store.answer(db,case,'story','Legacy story preserved','10',{})
        self.assertIn('story',self.store.detail(self.id)['answers'])
    def test_material_cross_case_or_path_escape_is_blocked(self):
        service=FileService(self.store,lambda p:{'state':'clean'})
        with self.assertRaises(ValueError):service.ingest('../escape','a.txt',b'content',{'actor':'operator'})
        result=service.ingest(self.id,'a.txt',b'content',{'actor':'10'});self.assertEqual(result['status'],'usable');self.assertEqual(len(result['report']['rules']),20)
        other=self.store.create({'name':'Other','edition':'Test','sandbox':True})
        with self.assertRaises(ValueError):service.ingest(other['id'],'a.txt',b'new',{'actor':'operator'},previous=result['id'])
    def test_scanner_absence_blocks_without_executing_parser_and_macros_are_blocked(self):
        service=FileService(self.store,lambda p:{'state':'unavailable'})
        result=service.ingest(self.id,'a.txt',b'content',{'actor':'operator'});self.assertEqual(result['status'],'blocked');self.assertEqual(result['report']['rules'][4]['state'],'not_executed')
        stream=io.BytesIO()
        with zipfile.ZipFile(stream,'w') as z:
            z.writestr('word/document.xml','<root><t>demo</t></root>');z.writestr('word/vbaProject.bin',b'not executable test data')
        service=FileService(self.store,lambda p:{'state':'clean'});result=service.ingest(self.id,'a.docx',stream.getvalue(),{'actor':'operator'})
        self.assertEqual(result['status'],'blocked');self.assertEqual(result['report']['rules'][6]['state'],'fail')
    def test_incomplete_pdf_reading_does_not_pass_and_image_derivative_removes_metadata(self):
        from pypdf import PdfWriter
        from PIL import Image
        w=PdfWriter();w.add_blank_page(width=100,height=100);stream=io.BytesIO();w.write(stream)
        service=FileService(self.store,lambda p:{'state':'clean'});result=service.ingest(self.id,'scan.pdf',stream.getvalue(),{'actor':'operator'})
        self.assertEqual(result['status'],'blocked')
        stream=io.BytesIO();Image.new('RGB',(1500,1800),'white').save(stream,format='JPEG',exif=Image.Exif())
        result=service.ingest(self.id,'photo.jpg',stream.getvalue(),{'actor':'operator'});self.assertEqual(result['status'],'usable')
        m=self.store.detail(self.id)['materials'][-1];path=self.store.root/m['path'];preview=path.with_suffix('.preview.jpg')
        with Image.open(preview) as im:self.assertFalse(im.getexif())

if __name__=='__main__':unittest.main()
