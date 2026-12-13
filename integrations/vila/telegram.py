"""External case adapter. No internal commands, model, filesystem or mission permissions."""
import hashlib,json,secrets,subprocess,time
from domain import LOCALES,FIELDS,PHOTO_FIELDS,enc,stamp
from telegram_security import sanitize_event,forwarded
from telegram_transport import TelegramError

class IntakeTelegram:
    def __init__(self,store,client=None,relay=None):self.store=store;self.client=client;self.relay=relay;self.last_health=None
    def roster(self,case):
        if not self.client:raise ValueError('Transporte Telegram não configurado.')
        chat=self.client.call('getChat',{'chat_id':int(case['chat'])})
        if chat.get('type')!='supergroup' or chat.get('username'):raise ValueError('É necessário um supergrupo privado.')
        bot=self.client.call('getMe');members=json.loads(case['members'])
        if self.client.call('getChatMemberCount',{'chat_id':int(case['chat'])})!=len(members)+1:raise ValueError('Há membros não cadastrados no grupo ou o quadro de membros mudou.')
        if self.client.call('getChatMember',{'chat_id':int(case['chat']),'user_id':bot['id']}).get('status')!='administrator':raise ValueError('Bot deve ser administrador do grupo privado.')
        for person in members:
            if self.client.call('getChatMember',{'chat_id':int(case['chat']),'user_id':int(person)}).get('status') not in {'creator','administrator','member'}:raise ValueError('Pessoa cadastrada não está ativa no grupo.')
    def bind(self,id,chat,person,team):
        if not str(chat).startswith('-100') or not str(chat)[1:].isdigit() or not str(person).isdigit():raise ValueError('IDs numéricos de grupo e pessoa são obrigatórios.')
        members={str(person):'participant'}
        for actor in team:
            if not str(actor).isdigit() or str(actor)==str(person):raise ValueError('ID da equipe inválido ou conflitante.')
            members[str(actor)]='team'
        with self.store.db() as db:
            db.execute('BEGIN IMMEDIATE');case=self.store.case(db,id)
            if case['chat']:raise ValueError('Grupo já vinculado; migração exige procedimento específico.')
            case.update(chat=str(chat),person=str(person),members=enc(members));self.roster(case)
            db.execute('UPDATE cases SET chat=?,person=?,members=? WHERE id=?',(str(chat),str(person),enc(members),id));self.store.event(db,id,'group_bound','operator',{'chat':str(chat),'person':str(person),'members':members})
            self.store.send(db,case,LOCALES[case['locale']]['welcome']);self.store.next_question(db,case)
        return {'ok':True,'requiresRelayRoute':True}
    def receive(self,event):
        safe=sanitize_event(event)
        message=(safe.get('callback_query') or {}).get('message') or safe.get('message') or safe.get('edited_message') or {}
        actor=(safe.get('callback_query') or {}).get('from') or message.get('from') or {}
        chat=str(message.get('chat',{}).get('id',''));user=str(actor.get('id',''))
        with self.store.db() as db:
            db.execute('BEGIN IMMEDIATE');row=db.execute('SELECT * FROM cases WHERE chat=?',(chat,)).fetchone()
            if not row:return {'ignored':True}
            case=dict(row)
            if user not in json.loads(case['members']) or forwarded(message) or safe.get('_security_rejected'):return {'ignored':True,'reason':'identity_or_secret_guard'}
            if db.execute('SELECT 1 FROM inbox WHERE update_id=?',(safe['update_id'],)).fetchone():return {'duplicate':True}
            if db.execute('SELECT count(*) FROM inbox WHERE case_id=? AND created>?',(case['id'],time.time()-600)).fetchone()[0]>=100:return {'ignored':True,'rateLimited':True}
            db.execute('INSERT INTO inbox(update_id,case_id,payload,status,created) VALUES (?,?,?,?,?)',(safe['update_id'],case['id'],enc(safe),'pending',time.time()))
        return {'persisted':True}
    def process(self):
        with self.store.db() as db:
            db.execute('BEGIN IMMEDIATE');row=db.execute("SELECT * FROM inbox WHERE status='pending' ORDER BY update_id LIMIT 1").fetchone()
            if not row:return False
            event=json.loads(row['payload']);case=self.store.case(db,row['case_id']);l=LOCALES[case['locale']]
            callback=event.get('callback_query');msg=(callback or {}).get('message') or event.get('message') or event.get('edited_message') or {};actor=str((callback or msg).get('from',{}).get('id',''));source={'update':row['update_id'],'message':msg.get('message_id'),'actor':actor,'chat':case['chat'],'edited':bool(event.get('edited_message'))}
            try:
                self.roster(case)
                self.store.event(db,case['id'],'telegram_in',actor,{'message':msg.get('text') or msg.get('caption'),'source':source,'callback':callback.get('data') if callback else None})
                if callback:
                    parts=callback.get('data','').split(':')
                    if len(parts)==3 and parts[0]=='c' and parts[2] in {'0','1'}:self.store.decide(db,case,parts[1],parts[2]=='1',actor,source)
                    elif len(parts)==2 and parts[0]=='s':
                        challenge=db.execute("SELECT * FROM challenges WHERE id=? AND case_id=? AND purpose='submit'",(parts[1],case['id'])).fetchone()
                        if not challenge or challenge['used'] or challenge['expires']<time.time() or challenge['digest']!=hashlib.sha256(enc(self.store.bundle(db,case)).encode()).hexdigest():raise ValueError('Conjunto alterado; peça um novo botão de envio.')
                        self.store.submit(db,case,actor,source);db.execute('UPDATE challenges SET used=1 WHERE id=?',(parts[1],));self.store.send(db,case,l['submitted'])
                    else:raise ValueError('Ação externa não permitida.')
                    self.store.callback_ack(db,case,callback['id'],l['received'])
                elif actor!=case['person']:
                    self.store.event(db,case['id'],'team_message',actor,source)
                else:
                    text=msg.get('text','').strip();command=text.split(' ',1)[0].lower().split('@')[0]
                    if command in {'/pausar','/pause'}:
                        db.execute('UPDATE cases SET paused=1 WHERE id=?',(case['id'],));self.store.send(db,case,l['paused'])
                    elif command in {'/humano','/human','/humain'}:
                        db.execute('UPDATE cases SET handoff=1 WHERE id=?',(case['id'],));self.store.send(db,case,l['human'])
                    elif command in {'/retomar','/resume','/reprendre'}:
                        db.execute('UPDATE cases SET paused=0 WHERE id=?',(case['id'],));self.store.next_question(db,case)
                    elif command in {'/idioma','/language','/langue'}:
                        locale=text.split(' ',1)[-1]
                        if locale not in LOCALES:raise ValueError('Use pt, en ou fr.')
                        db.execute('UPDATE cases SET locale=?,revision=revision+1 WHERE id=?',(locale,case['id']));case['locale']=locale;self.store.next_question(db,case)
                    elif command in {'/concluir','/submit','/terminer'}:
                        if self.store.blockers(db,case):self.store.send(db,case,l['blocked'])
                        else:
                            token=secrets.token_hex(16);d=hashlib.sha256(enc(self.store.bundle(db,case)).encode()).hexdigest();db.execute('INSERT INTO challenges VALUES (?,?,?,?,?,?,?,0)',(token,case['id'],'submit','',d,l['submit'],time.time()+3600))
                            self.store.send(db,case,l['submit']+'\n'+d,{'inline_keyboard':[[{'text':l['submit'],'callback_data':'s:'+token}]]})
                    elif command in {'/foto','/photo'}:
                        parts=text.split(' ',3)
                        if len(parts)!=4 or parts[2] not in PHOTO_FIELDS:raise ValueError('Use /photo ID author|subjects|context|origin|rights resposta.')
                        _,material,field,body=parts
                        row=db.execute('SELECT * FROM materials WHERE id=? AND case_id=?',(material,case['id'])).fetchone()
                        if not row or case['state'] in {'captured','closed'}:raise ValueError('Material não disponível para esta participação.')
                        metadata=json.loads(row['metadata']);old=dict(metadata);metadata[field]=body[:2000]
                        db.execute('UPDATE materials SET metadata=? WHERE id=?',(enc(metadata),material));db.execute('UPDATE cases SET revision=revision+1,updated=? WHERE id=?',(stamp(),case['id']))
                        self.store.event(db,case['id'],'photo_metadata_version',actor,{'material':material,'previous':old,'new':metadata,'source':source});self.store.next_question(db,self.store.case(db,case['id']))
                    elif command.startswith('/') and command not in {'/responder','/answer','/repondre'}:
                        raise ValueError('Comando de coleta desconhecido; não há comandos internos da vila neste grupo.')
                    elif msg.get('document') or msg.get('photo'):
                        attachment=msg.get('document') or msg['photo'][-1];name=attachment.get('file_name') or 'telegram-compressed.jpg'
                        if attachment.get('file_size',0)>20*1024*1024:raise ValueError('Arquivo acima do limite; a equipe deve usar recebimento assistido.')
                        payload={'fileId':attachment['file_id'],'name':name,'source':{**source,'declaredBytes':attachment.get('file_size'),'declaredMime':attachment.get('mime_type'),'compressedByTelegram':not bool(msg.get('document'))}}
                        db.execute('INSERT INTO jobs(id,case_id,kind,payload,status,available,created) VALUES (?,?,?,?,?,?,?)',(secrets.token_hex(16),case['id'],'file',enc(payload),'pending',time.time(),stamp()));self.store.send(db,case,l['file'])
                    elif text:
                        field=None;body=text
                        if command in {'/responder','/answer','/repondre'}:
                            parts=text.split(' ',2)
                            if len(parts)!=3:raise ValueError('Use /responder identity|area|topics|role|story|restrictions|sources texto.')
                            _,field,body=parts
                        elif msg.get('reply_to_message'):
                            q=db.execute('SELECT question FROM outbox WHERE case_id=? AND message_id=?',(case['id'],msg['reply_to_message']['message_id'])).fetchone();field=q['question'] if q else None
                        if not field:field=next((f for f in self.store.required_fields(case) if f not in self.store.current(db,case['id'])),None)
                        if not field:raise ValueError('Informe qual campo está corrigindo usando /responder campo texto.')
                        self.store.answer(db,case,field,body,actor,source);self.store.send(db,case,l['received']);self.store.next_question(db,self.store.case(db,case['id']))
                db.execute("UPDATE inbox SET status='processed',attempts=attempts+1 WHERE update_id=?",(row['update_id'],))
            except ValueError as exc:
                self.store.event(db,case['id'],'intake_guard','system',{'reason':str(exc)[:300],'source':source});db.execute("UPDATE inbox SET status='review',attempts=attempts+1 WHERE update_id=?",(row['update_id'],));self.store.send(db,case,l['blocked'])
        return True
    def flush(self):
        if not self.client:return False
        with self.store.db() as db:
            db.execute('BEGIN IMMEDIATE');row=db.execute("SELECT * FROM outbox WHERE status='pending' AND available<=? ORDER BY created LIMIT 1",(time.time(),)).fetchone()
            if not row:return False
            row=dict(row);case=self.store.case(db,row['case_id'])
            if db.execute("SELECT count(*) FROM outbox WHERE case_id=? AND sent_at>?",(case['id'],time.time()-60)).fetchone()[0]>=18:return False
            try:self.roster(case)
            except Exception:
                db.execute("UPDATE outbox SET status='blocked_security',error='group_roster_guard' WHERE id=?",(row['id'],));return False
            db.execute("UPDATE outbox SET status='sending',attempts=attempts+1 WHERE id=?",(row['id'],))
        try:
            payload=json.loads(row['payload']);method=payload.pop('_method','sendMessage')
            if method not in {'sendMessage','answerCallbackQuery'}:raise ValueError('Método de saída não autorizado.')
            result=self.client.call(method,payload);message_id=result.get('message_id') if isinstance(result,dict) else None
            with self.store.db() as db:
                db.execute("UPDATE outbox SET status='sent',message_id=?,sent_at=? WHERE id=?",(message_id,time.time(),row['id']));self.store.event(db,case['id'],'telegram_out','bot',{'messageId':message_id,'outbox':row['id'],'payload':json.loads(row['payload'])})
        except Exception:
            with self.store.db() as db:db.execute("UPDATE outbox SET status=?,error=? WHERE id=?",('ack_failed' if method=='answerCallbackQuery' else 'uncertain','callback_ack_failed' if method=='answerCallbackQuery' else 'send_result_unknown',row['id']))
        return True
