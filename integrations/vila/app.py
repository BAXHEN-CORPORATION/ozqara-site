"""Revista OZQARA independent local pilot; loopback console + durable case queue."""
import argparse,base64,hashlib,hmac,json,os,re,secrets,signal,socket,subprocess,sys,threading,time,urllib.request
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from domain import Store,enc,stamp,LOCALES
from files import FileService,MAX_BYTES
from operations import Operations
from telegram import IntakeTelegram
from telegram_transport import TelegramClient,NoRedirect
from knowledge_client import KnowledgeClient

HERE=Path(__file__).resolve().parent
class App:
    def __init__(self,root=None,config=None):
        self.store=Store(root or HERE/'private');self.lock=threading.RLock();self.stop=threading.Event()
        path=self.store.root/'config.json';self.config=config if config is not None else json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}
        cfg=self.config.get('telegram',{});client=TelegramClient(cfg) if cfg.get('enabled') else None
        self.channel=IntakeTelegram(self.store,client,cfg.get('relay'));self.files=FileService(self.store);self.operations=Operations(self.store,self.channel,self.files);self.bridge_status=None;self.last_tick=None
        self.knowledge=KnowledgeClient(self.store.root/'knowledge-client.json')
    def relay_command(self,*args):
        r=self.channel.relay
        if not r:raise ValueError('Relay não configurado.')
        if r.get('mode')=='local':
            script=r['script']
            if not re.fullmatch(r'/[A-Za-z0-9_./-]+',script) or '..' in Path(script).parts:raise ValueError('Relay local inválido.')
            return [sys.executable,script,*args]
        if r.get('mode','ssh')!='ssh':raise ValueError('Transporte do relay inválido.')
        return ['ssh','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=8','-i',r['identityFile'],r['user']+'@'+r['host'],'python3 /home/vozeslivres/.local/share/cut-engine-telegram/telegram_relay.py '+' '.join(args)]
    def poll(self):
        if not self.channel.client or not self.channel.relay:return
        with self.store.db() as db:
            if not db.execute('SELECT 1 FROM cases WHERE chat IS NOT NULL').fetchone():return
        result=subprocess.run(self.relay_command('pull','ozqara-editorial'),capture_output=True,timeout=25,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        if result.returncode or len(result.stdout)>600000:raise ValueError('Receptor editorial indisponível.')
        packet=json.loads(result.stdout);maximum=None
        for event in packet['events']:
            self.channel.receive(event);maximum=event['update_id']
        if maximum is not None:
            ack=subprocess.run(self.relay_command('ack',str(int(maximum)),'ozqara-editorial'),capture_output=True,timeout=20,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            if ack.returncode:raise ValueError('Eventos persistidos; confirmação ao relay pendente.')
        self.channel.last_health=packet['health']
    def route_group(self,id):
        with self.store.db() as db:case=self.store.case(db,id)
        if not case['chat']:raise ValueError('Grupo não vinculado.')
        self.channel.roster(case);r=self.channel.relay
        # Fixed remote program; only a previously validated numeric chat ID crosses stdin.
        script="""import json,sys,subprocess
from pathlib import Path
p=Path('/home/vozeslivres/.local/share/cut-engine-telegram/config.json')
chat=sys.stdin.readline().strip()
assert chat.startswith('-100') and chat[1:].isdigit()
c=json.loads(p.read_text());routes=c.setdefault('chatRoutes',{})
assert chat not in c['allowedChats'] or routes.get(chat)=='ozqara-editorial','Grupo já pertence ao consumidor interno'
routes[chat]='ozqara-editorial';c['allowedChats']=list(dict.fromkeys(c['allowedChats']+[chat]));p.write_text(json.dumps(c));p.chmod(0o600)
subprocess.run(['systemctl','--user','restart','cut-engine-telegram.service'],check=True)
print('{"ok":true}')
"""
        # Use a base64-encoded fixed program to leave stdin exclusively for the numeric argument.
        program="import base64;exec(base64.b64decode('"+base64.b64encode(script.encode()).decode()+"'))"
        if r.get('mode')=='local':command=[sys.executable,'-c',script]
        else:
            command=self.relay_command();command[-1]="python3 -c \""+program+"\""
        result=subprocess.run(command,input=(case['chat']+'\n').encode(),capture_output=True,timeout=35,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        if result.returncode:raise ValueError('Rota não alterada; conferir propriedade do grupo e relay.')
        return {'ok':True,'consumer':'ozqara-editorial','internalMissionCommands':False}
    def bridge(self):
        key=self.store.root/'cut-engine-bridge.key'
        if not key.exists():self.bridge_status={'connected':False,'reason':'not_configured'};return
        body=enc(self.store.summary()).encode();at=str(int(time.time()));nonce=secrets.token_hex(16)
        signature=hmac.new(key.read_bytes(),at.encode()+b'.'+nonce.encode()+b'.'+body,hashlib.sha256).hexdigest()
        request=urllib.request.Request('http://127.0.0.1:8765/api/projects/ozqara/status',data=body,headers={'Content-Type':'application/json','X-Project-Time':at,'X-Project-Nonce':nonce,'X-Project-Signature':signature},method='POST')
        try:
            opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
            with opener.open(request,timeout=3) as response:ok=response.status==200 and len(response.read(4096))<4096
            self.bridge_status={'connected':ok,'at':stamp(),'shared':'counts_only'}
        except Exception:self.bridge_status={'connected':False,'at':stamp(),'reason':'peer_unavailable'}
    def overview(self):
        with self.store.db() as db:
            cases=[dict(r) for r in db.execute('SELECT id,name,edition,locale,state,sandbox,paused,handoff,updated FROM cases ORDER BY created DESC')]
            jobs=[{**dict(r),'payload':json.loads(r['payload'])} for r in db.execute('SELECT * FROM jobs ORDER BY created DESC LIMIT 50')]
            outbox=[dict(r) for r in db.execute('SELECT id,case_id,status,attempts,error,created FROM outbox ORDER BY created DESC LIMIT 50')]
            backup=db.execute("SELECT value FROM settings WHERE key='last_backup'").fetchone()
        return {'project':'Revista OZQARA','cases':cases,'jobs':jobs,'outbox':outbox,'summary':self.store.summary(),'bridge':self.bridge_status,'lastTick':self.last_tick,'lastError':self.operations.last_error,'telegram':{'configured':bool(self.channel.client),'bot':'@'+self.config.get('telegram',{}).get('botUsername','não configurado'),'health':self.channel.last_health,'consumer':'ozqara-editorial'},'backup':json.loads(backup['value']) if backup else None,'team':json.loads((HERE/'team.json').read_text(encoding='utf-8')),'modelCalls':0,'location':'vps_private' if self.config.get('telegram',{}).get('relay',{}).get('mode')=='local' else 'local_pilot_with_vps_ingress'}
    def action(self,path,data):
        with self.lock:
            if path=='/api/cases':return self.store.create(data)
            if path=='/api/backup':return self.operations.backup()
            id=data.get('case')
            if path=='/api/export':return self.operations.export(id)
            if path=='/api/route':return self.route_group(id)
            if path=='/api/bind':return self.channel.bind(id,data['chat'],data['person'],data.get('team',[]))
            if path=='/api/import':
                raw=base64.b64decode(data['base64'],validate=True)
                if not 0<len(raw)<=MAX_BYTES:raise ValueError('Limite de 20 MiB excedido.')
                job=secrets.token_hex(16);staging=self.store.root/'staging';staging.mkdir(exist_ok=True);target=staging/(job+'.input');target.write_bytes(raw)
                with self.store.db() as db:
                    self.store.case(db,id);payload={'staged':str(target.relative_to(self.store.root)),'name':str(data['name'])[:200],'source':{'actor':'operator','assisted':True,'note':str(data.get('source',''))[:500]},'previous':data.get('previous'),'metadata':data.get('metadata',{})}
                    db.execute('INSERT INTO jobs(id,case_id,kind,payload,status,available,created) VALUES (?,?,?,?,?,?,?)',(job,id,'file',enc(payload),'pending',time.time(),stamp()))
                return {'queued':True,'job':job}
            with self.store.db() as db:
                db.execute('BEGIN IMMEDIATE');case=self.store.case(db,id)
                if path=='/api/answer':self.store.answer(db,case,data['field'],data['text'],'operator',{'console':True,'reason':str(data.get('reason',''))[:500]})
                elif path=='/api/consent':self.store.challenge(db,case,data['purpose'],data.get('scope',''))
                elif path=='/api/metadata':
                    row=db.execute('SELECT * FROM materials WHERE id=? AND case_id=?',(data['material'],id)).fetchone()
                    if not row:raise ValueError('Material não pertence ao caso.')
                    if case['state'] in {'captured','closed'}:raise ValueError('Reabrir a coleta antes de alterar.')
                    metadata={k:str(v)[:2000] for k,v in data['metadata'].items() if k in {'author','subjects','context','origin','rights','caption','intendedUse'}}
                    self.store.event(db,id,'metadata_revision','operator',{'material':row['id'],'previous':json.loads(row['metadata']),'new':metadata,'reason':str(data.get('reason',''))[:500]});db.execute('UPDATE materials SET metadata=? WHERE id=?',(enc(metadata),row['id']));db.execute('UPDATE cases SET revision=revision+1,updated=? WHERE id=?',(stamp(),id))
                elif path=='/api/case-control':
                    action=data['action']
                    if action=='reopen':db.execute("UPDATE cases SET state='collecting',revision=revision+1 WHERE id=?",(id,))
                    elif action in {'pause','resume','human','handoff_done'}:
                        key,value={'pause':('paused',1),'resume':('paused',0),'human':('handoff',1),'handoff_done':('handoff',0)}[action];db.execute('UPDATE cases SET '+key+'=? WHERE id=?',(value,id))
                    elif action=='reminders':
                        cfg=json.loads(case['config']);cfg['remindersEnabled']=data.get('enabled') is True;db.execute('UPDATE cases SET config=? WHERE id=?',(enc(cfg),id))
                    else:raise ValueError('Ação desconhecida. Encerrar grupo exige revisão do pacote exportado e reconciliação; exclusão não é suportada.')
                    self.store.event(db,id,'operator_'+action,'operator',{'reason':str(data.get('reason',''))[:500]})
                else:raise ValueError('Operação desconhecida.')
            return self.store.detail(id)
    def loop(self):
        tick=0
        while not self.stop.is_set():
            try:
                with self.lock:
                    if tick%5==0:self.poll()
                    for _ in range(20):
                        if not self.channel.process():break
                    self.operations.file_job();self.operations.reminders()
                    for _ in range(5):
                        if not self.channel.flush():break
                self.last_tick=stamp();self.operations.last_error=None
            except Exception as exc:self.operations.last_error=type(exc).__name__+'; eventos persistidos preservados para revisão.'
            # Project health must remain visible even when Telegram is unavailable.
            if tick%15==0:self.bridge()
            tick+=1;self.stop.wait(2)

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def valid_host(self):return self.headers.get('Host') in {'127.0.0.1:'+str(self.server.server_port),'localhost:'+str(self.server.server_port)}
    def send(self,value,status=200,mime='application/json; charset=utf-8'):
        raw=enc(value).encode() if not isinstance(value,bytes) else value
        self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(raw)));self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");self.end_headers();self.wfile.write(raw)
    def do_GET(self):
        if not self.valid_host():return self.send({'error':'Host inválido'},403)
        path=urlsplit(self.path);app=self.server.app
        try:
            if path.path=='/api/bootstrap':return self.send({'token':self.server.token,**app.overview()})
            if path.path=='/api/overview':return self.send(app.overview())
            if path.path.startswith('/api/knowledge'):
                result=app.knowledge.dispatch(path.path[len('/api/knowledge'):],parse_qs(path.query),'ozqara')
                return self.send(result,mime='application/octet-stream' if isinstance(result,bytes) else 'application/json; charset=utf-8')
            if path.path=='/api/case':return self.send(app.store.detail(parse_qs(path.query).get('id',[''])[0]))
            files={'/':('index.html','text/html; charset=utf-8'),'/app.js':('app.js','text/javascript; charset=utf-8'),'/style.css':('style.css','text/css; charset=utf-8'),'/knowledge.js':('knowledge.js','text/javascript; charset=utf-8'),'/knowledge-panel.js':('knowledge-panel.js','text/javascript; charset=utf-8'),'/knowledge.css':('knowledge.css','text/css; charset=utf-8')}
            if path.path not in files:return self.send({'error':'Não encontrado'},404)
            name,mime=files[path.path];return self.send((HERE/'static'/name).read_bytes(),mime=mime)
        except (ValueError,KeyError,TypeError):return self.send({'error':'Pedido inválido'},400)
    def do_POST(self):
        origin=self.headers.get('Origin');allowed={'http://127.0.0.1:'+str(self.server.server_port),'http://localhost:'+str(self.server.server_port)}
        if not self.valid_host() or origin not in allowed or not hmac.compare_digest(self.headers.get('X-Ozqara-Token',''),self.server.token):return self.send({'error':'Abra a vila pelo endereço local.'},403)
        try:
            size=int(self.headers.get('Content-Length','0'));limit=28*1024*1024 if self.path=='/api/import' else 30000
            if not 0<size<=limit:raise ValueError('Pedido maior que o limite.')
            data=json.loads(self.rfile.read(size))
            if self.path.startswith('/api/knowledge/'):
                return self.send(self.server.app.knowledge.dispatch(self.path[len('/api/knowledge'):],{},'ozqara',data))
            return self.send(self.server.app.action(self.path,data))
        except (ValueError,KeyError,TypeError) as exc:return self.send({'error':str(exc)[:500]},400)
        except Exception:return self.send({'error':'Operação preservada para revisão interna; conferir a fila.'},500)

class ExclusiveServer(ThreadingHTTPServer):
    allow_reuse_address=False
    def server_bind(self):
        if os.name=='nt':self.socket.setsockopt(socket.SOL_SOCKET,socket.SO_EXCLUSIVEADDRUSE,1)
        return super().server_bind()

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8767);args=parser.parse_args()
    owner=HERE/'private/deployment-owner.json'
    if owner.is_file() and json.loads(owner.read_text(encoding='utf-8')).get('servicesAllowed') is False:parser.exit(2,'A vila OZQARA ativa foi migrada para a VPS. Use o túnel privado.\n')
    app=App()
    server=ExclusiveServer(('127.0.0.1',args.port),Handler);server.app=app;server.token=secrets.token_hex(32);thread=threading.Thread(target=app.loop,daemon=True,name='ozqara-editorial');thread.start()
    signal.signal(signal.SIGTERM,lambda *_:threading.Thread(target=server.shutdown,daemon=True).start())
    try:server.serve_forever()
    finally:app.stop.set();thread.join(timeout=150);server.server_close()
if __name__=='__main__':main()
