"""Isolated local bridge. No production config, credentials or Telegram transport."""
import hashlib,json,sys
from pathlib import Path

sys.path.insert(0,str(Path(__file__).parent/'vila'))
from app import App
from domain import FIELDS,enc
from telegram import IntakeTelegram

class DemoTransport:
    """Deterministic sandbox transport; never connects to Telegram."""
    def call(self,method,payload=None,**kw):
        if method=='getChat':return {'id':-10090001,'type':'supergroup'}
        if method=='getMe':return {'id':9000}
        if method=='getChatMemberCount':return 2
        if method=='getChatMember':return {'status':'administrator' if payload['user_id']==9000 else 'creator'}
        return {'message_id':100}

def main():
    request=json.loads(sys.stdin.read());root=Path(request['root']).resolve()
    app=App(root,{})
    action=request['action'];data=request.get('data',{})
    if action=='create':
        key='site:'+data['reference']
        with app.store.db() as db:existing=db.execute('SELECT value FROM settings WHERE key=?',(key,)).fetchone()
        if existing: result=app.store.detail(existing['value'])
        else:
            result=app.store.create({'name':data['name'],'edition':'revista-nova-e01','locale':data['locale'],
              'sandbox':data['demo'],'paymentConfirmed':True,'minPhotos':0 if data['demo'] else 1,
              'privacyNotice':'Ensaio local com dados fictícios.' if data['demo'] else data.get('privacyNotice','')})
            with app.store.db() as db:db.execute('INSERT INTO settings(key,value) VALUES (?,?)',(key,result['id']))
        result={'id':result['id'],'locale':result['locale'],'state':result['state']}
    elif action=='detail':result=app.store.detail(data['id'])
    elif action=='pause':
        with app.store.db() as db:
            app.store.case(db,data['id']);db.execute('UPDATE cases SET paused=1 WHERE id=?',(data['id'],))
            app.store.event(db,data['id'],'site_archive_cutoff','operator',{'remindersPaused':True})
        result={'paused':True}
    elif action=='photo':
        from PIL import Image,ImageOps
        case=app.store.detail(data['id'])
        if case['state']!='captured':raise ValueError('A coleta precisa estar confirmada antes de selecionar a foto.')
        with app.store.db() as db:
            if not app.store.consent_ok(db,app.store.case(db,case['id']),'photo'):raise ValueError('Autorização de foto ausente ou desatualizada.')
        material=next((item for item in case['materials'] if item['id']==data['material']),None)
        if not material or material['status']!='usable' or material['report'].get('kind')!='image':raise ValueError('Selecione uma imagem validada desta participação.')
        source=(root/material['path']).resolve()
        if not source.is_relative_to(root/'cases'/case['id']) or hashlib.sha256(source.read_bytes()).hexdigest()!=material['sha']:raise ValueError('Integridade da foto inválida.')
        folder=root/'site-photos';folder.mkdir(exist_ok=True);filename=material['id']+'.jpg';target=folder/filename
        with Image.open(source) as image:
            image=ImageOps.exif_transpose(image);image.thumbnail((2200,2200));image.convert('RGB').save(target,'JPEG',quality=90,exif=b'')
        result={'materialId':material['id'],'file':filename,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'credit':material['metadata']['author']}
    elif action=='demo-capture':
        case=app.store.detail(data['id'])
        if not case['sandbox']:raise ValueError('Simulação permitida apenas em caso fictício.')
        if case['state']!='captured':
            channel=IntakeTelegram(app.store,DemoTransport());channel.bind(case['id'],'-10090001','10',[])
            profiles={'pt':('Tecnologia','Tecnologia, Recomeços'),'en':('Technology','Technology, New beginnings'),'fr':('Technologie','Technologie, Nouveaux départs')}
            area,topics=profiles[case['locale']]
            sample={'identity':'Pessoa de demonstração, personagem fictícia.','area':area,'topics':topics,'role':'Profissional de tecnologia em um ensaio editorial.',
              'story':'Esta é uma história fictícia criada apenas para validar o percurso editorial da OZQARA. O relato acompanha uma pessoa que recomeça, compartilha seu conhecimento e encontra novas conexões. Nenhum fato ou depoimento desta demonstração é atribuído a uma pessoa real.',
              'restrictions':'Conteúdo fictício; manter a identificação de demonstração. Notas internas não devem ser publicadas.',
              'sources':'Ensaio de software; não há entrevista nem participante real.'}
            for field in FIELDS:
                with app.store.db() as db:app.store.answer(db,app.store.case(db,case['id']),field,sample[field],'demo-participant',{'demo':True})
            for purpose in ['privacy','text']:
                with app.store.db() as db:
                    current=app.store.case(db,case['id']);challenge=app.store.challenge(db,current,purpose)
                    app.store.decide(db,current,challenge,True,'10',{'demo':True})
            with app.store.db() as db:app.store.submit(db,app.store.case(db,case['id']),'10',{'demo':True})
        result={'id':case['id'],'state':'captured','demo':True}
    elif action=='export':
        case=app.store.detail(data['id'])
        if case['state']!='captured' or not case['receipts'] or case['blockers']:raise ValueError('A coleta ainda não possui entrega confirmada e completa.')
        exported=app.operations.export(data['id']);folder=Path(exported['path']).resolve()
        if not folder.is_relative_to(root/'exports'):raise ValueError('Arquivo fora da raiz de exportação.')
        manifest=json.loads((folder/'manifest.json').read_text(encoding='utf-8'))
        for relative,proof in manifest.items():
            target=(folder/relative).resolve()
            if not target.is_relative_to(folder) or target.is_symlink():raise ValueError('Caminho de material inválido.')
            content=target.read_bytes()
            if len(content)!=proof['bytes'] or hashlib.sha256(content).hexdigest()!=proof['sha256']:raise ValueError('Integridade F02 inválida.')
        raw=(folder/'case.json').read_bytes()
        result={'case':json.loads(raw),'sha256':hashlib.sha256(raw).hexdigest(),'exportId':exported['id']}
    else:raise ValueError('Ação não permitida.')
    print(enc(result))

if __name__=='__main__':
    try:main()
    except Exception as exc:
        print(json.dumps({'error':str(exc)[:300]},ensure_ascii=False));sys.exit(1)
