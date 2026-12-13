"""Independent editorial case domain. No model, banking, publishing or shell authority."""
from contextlib import contextmanager
from datetime import datetime,timezone
import hashlib,html,json,re,secrets,sqlite3,time,unicodedata
from pathlib import Path

HERE=Path(__file__).resolve().parent
LOCALES=json.loads((HERE/'locales.json').read_text(encoding='utf-8'))
LEGACY_FIELDS=('identity','role','story','restrictions','sources')
FIELDS=('identity','area','topics','role','story','restrictions','sources')
PHOTO_FIELDS=('author','subjects','context','origin','rights')
PURPOSES=('privacy','text','photo','publicity','connect','contact')
def stamp():return datetime.now(timezone.utc).isoformat()
def enc(v):return json.dumps(v,ensure_ascii=False,sort_keys=True)
def digest(v):return hashlib.sha256(enc(v).encode()).hexdigest()
def identifier(v):
    if not isinstance(v,str) or not re.fullmatch('[a-f0-9]{32}',v):raise ValueError('Identificador inválido.')
    return v

class Store:
    def __init__(self,root):
        self.root=Path(root).resolve();self.root.mkdir(parents=True,exist_ok=True);self.database=self.root/'editorial.sqlite3'
        with self.db() as db:
            db.executescript('''
            CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY,edition TEXT,name TEXT,locale TEXT,state TEXT,payment_actor TEXT,payment_at TEXT,created TEXT,updated TEXT,revision INTEGER,chat TEXT UNIQUE,person TEXT,members TEXT,sandbox INTEGER DEFAULT 0,paused INTEGER DEFAULT 0,handoff INTEGER DEFAULT 0,last_activity REAL,reminders INTEGER DEFAULT 0,last_reminder REAL DEFAULT 0,timezone TEXT DEFAULT 'Europe/Lisbon',config TEXT);
            CREATE TABLE IF NOT EXISTS answers(id TEXT PRIMARY KEY,case_id TEXT,field TEXT,body TEXT,source TEXT,created TEXT,revision INTEGER);
            CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,case_id TEXT,kind TEXT,actor TEXT,at TEXT,body TEXT);
            CREATE TABLE IF NOT EXISTS inbox(update_id INTEGER PRIMARY KEY,case_id TEXT,payload TEXT,status TEXT,created REAL,attempts INTEGER DEFAULT 0);
            CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,case_id TEXT,kind TEXT,payload TEXT,status TEXT,attempts INTEGER DEFAULT 0,available REAL,error TEXT,created TEXT);
            CREATE TABLE IF NOT EXISTS materials(id TEXT PRIMARY KEY,case_id TEXT,version INTEGER,previous TEXT,name TEXT,sha TEXT,bytes INTEGER,path TEXT,source TEXT,report TEXT,metadata TEXT,status TEXT,created TEXT);
            CREATE TABLE IF NOT EXISTS consents(id TEXT PRIMARY KEY,case_id TEXT,purpose TEXT,scope TEXT,version TEXT,wording TEXT,digest TEXT,actor TEXT,decision INTEGER,source TEXT,at TEXT);
            CREATE TABLE IF NOT EXISTS challenges(id TEXT PRIMARY KEY,case_id TEXT,purpose TEXT,scope TEXT,digest TEXT,wording TEXT,expires REAL,used INTEGER DEFAULT 0);
            CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY,case_id TEXT,payload TEXT,status TEXT,attempts INTEGER DEFAULT 0,available REAL,message_id INTEGER,error TEXT,question TEXT,created TEXT);
            CREATE TABLE IF NOT EXISTS receipts(id TEXT PRIMARY KEY,case_id TEXT,digest TEXT,payload TEXT,at TEXT);
            CREATE TABLE IF NOT EXISTS exports(id TEXT PRIMARY KEY,case_id TEXT,path TEXT,manifest TEXT,at TEXT,restored TEXT);
            CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
            ''')
            if 'sent_at' not in {r[1] for r in db.execute('PRAGMA table_info(outbox)')}:db.execute('ALTER TABLE outbox ADD COLUMN sent_at REAL')
            # Never replay work with an unknown side effect after a crash.
            db.execute("UPDATE outbox SET status='uncertain',error='restart_during_send' WHERE status='sending'")
            db.execute("UPDATE jobs SET status='pending' WHERE status='running' AND kind='file'")
    @contextmanager
    def db(self):
        db=sqlite3.connect(self.database,timeout=20);db.row_factory=sqlite3.Row
        db.execute('PRAGMA journal_mode=WAL');db.execute('PRAGMA foreign_keys=ON')
        try:
            with db:yield db
        finally:db.close()
    def case(self,db,id):
        row=db.execute('SELECT * FROM cases WHERE id=?',(identifier(id),)).fetchone()
        if not row:raise ValueError('Participação não encontrada.')
        return dict(row)
    def event(self,db,case,kind,actor,body):
        db.execute('INSERT INTO events(case_id,kind,actor,at,body) VALUES (?,?,?,?,?)',(case,kind,str(actor),stamp(),enc(body)))
    def create(self,data):
        if data.get('paymentConfirmed') is not True and not data.get('sandbox'):raise ValueError('A equipe deve confirmar o pagamento fora do grupo antes de abrir a coleta.')
        locale=data.get('locale','pt')
        if locale not in LOCALES:raise ValueError('Idioma não suportado.')
        name=str(data.get('name','')).strip();edition=str(data.get('edition','')).strip()
        if not name or not edition or len(name)>160 or len(edition)>120:raise ValueError('Nome e edição são obrigatórios e devem ser breves.')
        cfg={'minPhotos':int(data.get('minPhotos',1)),'minPixels':[1200,1200],'remindersEnabled':False,'privacyVersion':'pilot-1','privacyNotice':str(data.get('privacyNotice','')).strip()[:6000],'profileRequired':True}
        if not 0<=cfg['minPhotos']<=10:raise ValueError('Quantidade de fotos inválida.')
        id=secrets.token_hex(16);at=stamp()
        with self.db() as db:
            db.execute('INSERT INTO cases(id,edition,name,locale,state,payment_actor,payment_at,created,updated,revision,members,sandbox,last_activity,config) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(id,edition,name,locale,'collecting','operator',None if data.get('sandbox') else at,at,at,1,'{}',int(bool(data.get('sandbox'))),time.time(),enc(cfg)))
            self.event(db,id,'case_created','operator',{'paymentConfirmed':not data.get('sandbox'),'sandbox':bool(data.get('sandbox'))})
        return self.detail(id)
    def answer(self,db,case,field,body,actor,source):
        if field not in FIELDS or not isinstance(body,str) or not 1<=len(body.strip())<=20000:raise ValueError('Campo ou resposta inválido.')
        if case['state'] in {'captured','closed'}:raise ValueError('Reabrir a coleta explicitamente antes de alterar.')
        l=LOCALES[case['locale']]
        if json.loads(case['config']).get('profileRequired'):
            answers=self.current(db,case['id'])
            if field in {'role','story','restrictions','sources'} and any(f not in answers for f in ('area','topics')):raise ValueError(l['profileFirst'])
        if field=='area' and not 2<=len(body.strip())<=100:raise ValueError(l['areaInvalid'])
        if field=='topics':
            topics=[t.strip() for t in re.split('[,;\n]+',body) if t.strip()]
            unique={''.join(c for c in unicodedata.normalize('NFD',t) if not unicodedata.combining(c)).lower():t for t in topics}
            if len(body.strip())>800 or not 1<=len(unique)<=12 or any(not 2<=len(t)<=60 for t in topics):raise ValueError(l['topicsInvalid'])
        revision=case['revision']+1
        db.execute('INSERT INTO answers VALUES (?,?,?,?,?,?,?)',(secrets.token_hex(16),case['id'],field,body.strip(),enc(source),stamp(),revision))
        db.execute('UPDATE cases SET revision=?,updated=?,last_activity=?,reminders=0 WHERE id=?',(revision,stamp(),time.time(),case['id']))
        self.event(db,case['id'],'answer_version',actor,{'field':field,'revision':revision,'source':source})
    def current(self,db,id):
        result={}
        for r in db.execute('SELECT * FROM answers WHERE case_id=? ORDER BY revision,id',(id,)):result[r['field']]={'text':r['body'],'id':r['id'],'revision':r['revision'],'source':json.loads(r['source'])}
        return result
    def required_fields(self,case):
        return FIELDS if json.loads(case['config']).get('profileRequired') else LEGACY_FIELDS
    def bundle(self,db,case):
        return {'case':case['id'],'edition':case['edition'],'locale':case['locale'],'answers':self.current(db,case['id']),'materials':[{'id':r['id'],'sha256':r['sha'],'metadata':json.loads(r['metadata'])} for r in db.execute('SELECT * FROM materials WHERE case_id=? AND id NOT IN (SELECT previous FROM materials WHERE previous IS NOT NULL) ORDER BY id',(case['id'],))]}
    def scope_digest(self,db,case,purpose,scope):
        bundle=self.bundle(db,case)
        if purpose=='privacy':return digest({'case':case['id'],'notice':json.loads(case['config'])['privacyNotice'],'version':json.loads(case['config'])['privacyVersion']})
        if purpose=='contact':return digest({'case':case['id'],'contact':scope})
        return digest({'purpose':purpose,'scope':scope,'bundle':bundle})
    def consent_ok(self,db,case,purpose,scope=''):
        row=db.execute('SELECT * FROM consents WHERE case_id=? AND purpose=? AND scope=? ORDER BY rowid DESC LIMIT 1',(case['id'],purpose,scope)).fetchone()
        return bool(row and row['decision'] and row['digest']==self.scope_digest(db,case,purpose,scope))
    def challenge(self,db,case,purpose,scope=''):
        if purpose not in PURPOSES or len(scope)>300:raise ValueError('Finalidade inválida.')
        cfg=json.loads(case['config'])
        if purpose=='privacy' and not cfg['privacyNotice']:raise ValueError('Configurar o aviso de privacidade antes de solicitar ciência.')
        if purpose=='contact' and not scope:raise ValueError('Informe o contato específico.')
        token=secrets.token_hex(16);d=self.scope_digest(db,case,purpose,scope)
        wording=LOCALES[case['locale']][purpose]+': '+(cfg['privacyNotice'] if purpose=='privacy' else scope or case['edition'])+'\n'+{'pt':'Conjunto / material: ','en':'Submission / material: ','fr':'Ensemble / document : '}[case['locale']]+d
        db.execute('INSERT INTO challenges VALUES (?,?,?,?,?,?,?,0)',(token,case['id'],purpose,scope,d,wording,time.time()+86400))
        l=LOCALES[case['locale']]
        self.send(db,case,l['consent']+'\n\n'+wording,{'inline_keyboard':[[{'text':l['yes'],'callback_data':'c:'+token+':1'},{'text':l['no'],'callback_data':'c:'+token+':0'}]]})
        return token
    def decide(self,db,case,token,decision,actor,source):
        row=db.execute('SELECT * FROM challenges WHERE id=? AND case_id=?',(token,case['id'])).fetchone()
        if str(actor)!=case['person']:raise ValueError('Somente a pessoa ou representante vinculado pode decidir.')
        if not row or row['used'] or row['expires']<time.time() or row['digest']!=self.scope_digest(db,case,row['purpose'],row['scope']):raise ValueError('Solicitação vencida ou conjunto alterado; solicitar novamente.')
        db.execute('INSERT INTO consents VALUES (?,?,?,?,?,?,?,?,?,?,?)',(secrets.token_hex(16),case['id'],row['purpose'],row['scope'],'1',row['wording'],row['digest'],str(actor),int(decision),enc(source),stamp()))
        db.execute('UPDATE challenges SET used=1 WHERE id=?',(token,));self.event(db,case['id'],'consent_decision',actor,{'purpose':row['purpose'],'scope':row['scope'],'decision':bool(decision),'digest':row['digest'],'source':source})
    def blockers(self,db,case):
        result=['field:'+f for f in self.required_fields(case) if f not in self.current(db,case['id'])]
        cfg=json.loads(case['config'])
        materials=[dict(r) for r in db.execute("SELECT * FROM materials WHERE case_id=? AND id NOT IN (SELECT previous FROM materials WHERE previous IS NOT NULL)",(case['id'],))]
        photos=[r for r in materials if Path(r['name']).suffix.lower() in {'.jpg','.jpeg','.png','.webp','.heic','.heif'}]
        usable=[r for r in photos if r['status']=='usable' and json.loads(r['report']).get('kind')=='image']
        if len({r['sha'] for r in usable})<cfg['minPhotos']:result.append('photos:usable_minimum')
        if any(r['status']!='usable' for r in materials):result.append('files:validation_pending')
        for r in usable:
            if any(not json.loads(r['metadata']).get(k) for k in ['author','subjects','context','origin','rights']):result.append('photo:credits:'+r['id'])
        for purpose in ['privacy','text']+(['photo'] if photos else []):
            if not self.consent_ok(db,case,purpose):result.append('consent:'+purpose)
        return result
    def submit(self,db,case,actor,source):
        if str(actor)!=case['person']:raise ValueError('A conclusão depende da pessoa vinculada.')
        blockers=self.blockers(db,case)
        if blockers:raise ValueError('Pendências: '+', '.join(blockers))
        bundle=self.bundle(db,case);receipt={'id':secrets.token_hex(16),'case':case['id'],'revision':case['revision'],'digest':digest(bundle),'actor':str(actor),'source':source,'at':stamp(),'editorialApproval':False,'publicationAuthorized':False,'sandbox':bool(case['sandbox'])}
        db.execute('INSERT INTO receipts VALUES (?,?,?,?,?)',(receipt['id'],case['id'],receipt['digest'],enc(receipt),receipt['at']))
        db.execute("UPDATE cases SET state='captured',updated=? WHERE id=?",(stamp(),case['id']));self.event(db,case['id'],'captured',actor,receipt)
        return receipt
    def send(self,db,case,text,markup=None,question=None):
        if not case.get('chat'):return
        if db.execute("SELECT count(*) FROM outbox WHERE case_id=? AND status IN ('pending','sending','uncertain','blocked_security')",(case['id'],)).fetchone()[0]>=100:raise ValueError('Limite de mensagens pendentes; equipe deve conferir a saída.')
        payload={'chat_id':int(case['chat']),'text':text[:4000]}
        if markup:payload['reply_markup']=markup
        db.execute('INSERT INTO outbox(id,case_id,payload,status,available,question,created) VALUES (?,?,?,?,?,?,?)',(secrets.token_hex(16),case['id'],enc(payload),'pending',time.time(),question,stamp()))
    def callback_ack(self,db,case,callback_id,text):
        payload={'_method':'answerCallbackQuery','callback_query_id':str(callback_id),'text':text[:180]}
        db.execute('INSERT INTO outbox(id,case_id,payload,status,available,created) VALUES (?,?,?,?,?,?)',(secrets.token_hex(16),case['id'],enc(payload),'pending',time.time(),stamp()))
    def next_question(self,db,case):
        current=self.current(db,case['id']);field=next((f for f in self.required_fields(case) if f not in current),None)
        if field:self.send(db,case,LOCALES[case['locale']][field],question=field)
        else:
            for row in db.execute("SELECT * FROM materials WHERE case_id=? AND id NOT IN (SELECT previous FROM materials WHERE previous IS NOT NULL) ORDER BY created",(case['id'],)):
                if json.loads(row['report']).get('kind')!='image':continue
                metadata=json.loads(row['metadata']);missing=next((k for k in PHOTO_FIELDS if not metadata.get(k)),None)
                if missing:
                    labels={'pt':{'author':'Quem é o autor e qual crédito deve aparecer?','subjects':'Quem aparece nesta imagem?','context':'Qual é o contexto desta imagem?','origin':'De onde veio esta imagem?','rights':'Qual evidência permite o uso desta foto?'},'en':{'author':'Who is the photographer and what credit should appear?','subjects':'Who is shown in this image?','context':'What is the context of this image?','origin':'Where did this image come from?','rights':'What evidence permits use of this photo?'},'fr':{'author':'Qui est l’auteur et quel crédit doit apparaître ?','subjects':'Qui figure sur cette image ?','context':'Quel est le contexte de cette image ?','origin':'D’où vient cette image ?','rights':'Quelle preuve permet l’usage de cette photo ?'}}
                    self.send(db,case,row['name']+' · '+row['id']+'\n'+labels[case['locale']][missing]+'\n/photo '+row['id']+' '+missing+' …',question='photo:'+row['id']+':'+missing);break
        return field
    def detail(self,id):
        with self.db() as db:
            c=self.case(db,id);return {**c,'members':json.loads(c['members']),'config':json.loads(c['config']),'answers':self.current(db,id),'blockers':self.blockers(db,c),'materials':[{**dict(r),'source':json.loads(r['source']),'metadata':json.loads(r['metadata']),'report':json.loads(r['report'])} for r in db.execute('SELECT * FROM materials WHERE case_id=? ORDER BY created',(id,))],'consents':[{**dict(r),'validNow':r['digest']==self.scope_digest(db,c,r['purpose'],r['scope'])} for r in db.execute('SELECT * FROM consents WHERE case_id=? ORDER BY rowid DESC',(id,))],'events':[{**dict(r),'body':json.loads(r['body'])} for r in db.execute('SELECT * FROM events WHERE case_id=? ORDER BY id DESC LIMIT 100',(id,))],'receipts':[json.loads(r['payload']) for r in db.execute('SELECT * FROM receipts WHERE case_id=?',(id,))]}
    def summary(self):
        with self.db() as db:
            return {'project':'ozqara','revision':1,'cases':db.execute('SELECT count(*) FROM cases WHERE sandbox=0').fetchone()[0],'pendingJobs':db.execute("SELECT count(*) FROM jobs WHERE status IN ('pending','running')").fetchone()[0],'blockedFiles':db.execute("SELECT count(*) FROM materials WHERE status!='usable'").fetchone()[0],'captured':db.execute("SELECT count(*) FROM cases WHERE state='captured' AND sandbox=0").fetchone()[0]}
