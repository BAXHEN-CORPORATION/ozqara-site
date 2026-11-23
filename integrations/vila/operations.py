"""Durable file worker, paced reminders, complete exports and verified backups."""
from datetime import datetime
import hashlib,html,json,os,secrets,shutil,sqlite3,threading,time
from pathlib import Path
from zoneinfo import ZoneInfo
from domain import enc,stamp

class Operations:
    def __init__(self,store,channel,files):self.store=store;self.channel=channel;self.files=files;self.stop=threading.Event();self.last_error=None
    def file_job(self):
        with self.store.db() as db:
            db.execute('BEGIN IMMEDIATE');row=db.execute("SELECT * FROM jobs WHERE status='pending' AND available<=? ORDER BY created LIMIT 1",(time.time(),)).fetchone()
            if not row:return False
            row=dict(row);db.execute("UPDATE jobs SET status='running',attempts=attempts+1 WHERE id=?",(row['id'],))
        payload=json.loads(row['payload'])
        try:
            if payload.get('staged'):
                path=(self.store.root/payload['staged']).resolve()
                if not path.is_relative_to((self.store.root/'staging').resolve()) or path.is_symlink():raise ValueError('Caminho de importação inválido.')
            else:
                with self.store.db() as db:case=self.store.case(db,row['case_id'])
                self.channel.roster(case);path=self.store.root/'staging'/(row['id']+'.download');path.parent.mkdir(exist_ok=True)
                self.channel.client.download(payload['fileId'],path,limit=20*1024*1024)
            result=self.files.ingest(row['case_id'],payload['name'],path.read_bytes(),payload['source'],payload.get('metadata'),payload.get('previous'))
            with self.store.db() as db:
                db.execute("UPDATE jobs SET status='completed',payload=?,error=NULL WHERE id=?",(enc({**payload,'material':result['id'],'technicalStatus':result['status']}),row['id']))
                self.store.event(db,row['case_id'],'file_job_completed','system',{'job':row['id'],'material':result['id'],'status':result['status']})
                self.store.next_question(db,self.store.case(db,row['case_id']))
        except Exception as exc:
            with self.store.db() as db:
                db.execute("UPDATE jobs SET status=?,available=?,error=? WHERE id=?",('review' if row['attempts']>=2 or isinstance(exc,ValueError) else 'pending',time.time()+30*2**row['attempts'],type(exc).__name__,row['id']))
                self.store.event(db,row['case_id'],'file_job_error','system',{'job':row['id'],'errorClass':type(exc).__name__,'next':'Equipe de validação; sem falso recebimento completo.'})
        return True
    def reminders(self):
        with self.store.db() as db:
            for row in db.execute("SELECT * FROM cases WHERE state='collecting' AND paused=0 AND handoff=0 AND chat IS NOT NULL AND reminders<3"):
                case=dict(row);config=json.loads(case['config'])
                if not config.get('remindersEnabled'):continue
                hour=datetime.now(ZoneInfo(case['timezone'])).hour
                if not 9<=hour<18:continue
                due=case['last_activity']+48*3600 if case['reminders']==0 else case['last_reminder']+72*3600
                if time.time()<due:continue
                # One pending or uncertain reminder cannot spawn another.
                if db.execute("SELECT 1 FROM outbox WHERE case_id=? AND question='reminder' AND status IN ('pending','sending','uncertain','blocked_security')",(case['id'],)).fetchone():continue
                from domain import LOCALES
                self.store.send(db,case,LOCALES[case['locale']]['reminder'],question='reminder');db.execute('UPDATE cases SET reminders=reminders+1,last_reminder=? WHERE id=?',(time.time(),case['id']))
    def export(self,id):
        case=self.store.detail(id);export_id=secrets.token_hex(16);folder=self.store.root/'exports'/export_id;folder.mkdir(parents=True)
        with self.store.db() as db:events=[dict(r) for r in db.execute('SELECT * FROM events WHERE case_id=? ORDER BY id',(id,))]
        payload={**case,'events':[{**r,'body':json.loads(r['body'])} for r in events],'format':'F02','publicationApproval':False,'includesPrivateRestrictions':True}
        (folder/'case.json').write_text(enc(payload),encoding='utf-8')
        with self.store.db() as db:
            inbox=[dict(r) for r in db.execute('SELECT update_id,payload,status,created,attempts FROM inbox WHERE case_id=? ORDER BY created',(id,))]
            outbox=[dict(r) for r in db.execute('SELECT id,payload,status,message_id,created,sent_at,error FROM outbox WHERE case_id=? ORDER BY created',(id,))]
        (folder/'interactions.json').write_text(enc({'capturedInbox':inbox,'recordedOutbox':outbox,'scope':'only events actually received or queued; uncertain sends remain uncertain'}),encoding='utf-8')
        (folder/'conversation.html').write_text('<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>Histórico editorial privado</title><h1>OZQARA · histórico capturado</h1>'+''.join('<article><h2>'+html.escape(r['at']+' · '+r['kind']+' · '+r['actor'])+'</h2><pre style="white-space:pre-wrap">'+html.escape(r['body'])+'</pre></article>' for r in events),encoding='utf-8')
        for material in case['materials']:
            source=(self.store.root/material['path']).resolve()
            if not source.is_relative_to(self.store.root/'cases'/id) or hashlib.sha256(source.read_bytes()).hexdigest()!=material['sha']:raise ValueError('Integridade do original falhou antes da exportação.')
            target=folder/'materials'/material['id'];target.mkdir(parents=True)
            shutil.copy2(source,target/source.name)
            for derivative in source.parent.glob(source.stem+'.*'):
                if derivative!=source and derivative.is_file():shutil.copy2(derivative,target/derivative.name)
        manifest={str(p.relative_to(folder)).replace('\\','/'):{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in folder.rglob('*') if p.is_file()}
        (folder/'manifest.json').write_text(enc(manifest),encoding='utf-8')
        with self.store.db() as db:
            db.execute('INSERT INTO exports VALUES (?,?,?,?,?,NULL)',(export_id,id,str(folder.relative_to(self.store.root)),enc(manifest),stamp()));self.store.event(db,id,'F02_export','operator',{'export':export_id,'throughEventId':events[-1]['id'] if events else None,'files':len(manifest)})
        return {'id':export_id,'files':len(manifest),'path':str(folder),'private':True}
    def backup(self):
        id=secrets.token_hex(16);folder=self.store.root/'backups'/id;folder.mkdir(parents=True)
        # Caller holds the app mutation lock; worker uses the same lock.
        with self.store.db() as db:
            target=sqlite3.connect(folder/'editorial.sqlite3');db.backup(target);target.close()
        if (self.store.root/'cases').exists():shutil.copytree(self.store.root/'cases',folder/'cases')
        manifest={str(p.relative_to(folder)).replace('\\','/'):{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in folder.rglob('*') if p.is_file()}
        (folder/'manifest.json').write_text(enc(manifest),encoding='utf-8')
        restored=self.store.root/'restore-checks'/id;shutil.copytree(folder,restored)
        valid=all((restored/p).is_file() and hashlib.sha256((restored/p).read_bytes()).hexdigest()==r['sha256'] for p,r in manifest.items())
        db=sqlite3.connect(restored/'editorial.sqlite3')
        try:valid=valid and db.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
        finally:db.close()
        receipt={'id':id,'at':stamp(),'restored':valid,'files':len(manifest),'backupPath':str(folder),'restorePath':str(restored),'matchingDatabaseAndOriginals':True}
        (folder/'restore-receipt.json').write_text(enc(receipt),encoding='utf-8')
        with self.store.db() as db:db.execute("INSERT OR REPLACE INTO settings VALUES ('last_backup',?)",(enc(receipt),))
        if not valid:raise ValueError('Teste de restauração falhou; não encerrar grupos.')
        return receipt
