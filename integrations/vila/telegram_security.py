"""Deterministic guards at Telegram's trust boundary. No model-based permissions."""
import copy
import json
import re

TOKEN=re.compile(r'\b\d{6,20}:[A-Za-z0-9_-]{20,}\b')
CREDENTIAL=re.compile(r'(?i)(\b(?:access[_-]?token|refresh[_-]?token|client[_-]?secret|api[_-]?key|password|senha)\s*[:=]\s*[\"\']?)[^\s\"\',;]{8,}')
KEY=re.compile(r'-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)')

def redact(text):
    text=KEY.sub('[private key removed]',str(text))
    text=re.sub(r"(?i)(\b[A-Z0-9_]*(?:TOKEN|APP[_-]?SECRET|API[_-]?KEY|PASSWORD|SENHA)\s*[:=]\s*[\"']?)[^\s\"',;]{8,}",r'\1[removed]',text)
    text=TOKEN.sub('[bot token removed]',text)
    text=CREDENTIAL.sub(r'\1[removed]',text)
    text=re.sub(r'(?i)\bBearer\s+[A-Za-z0-9._~+/-]{16,}=?','Bearer [removed]',text)
    text=re.sub(r'\bEAA[A-Za-z0-9]{50,}\b','[Meta credential removed]',text)
    return re.sub(r'\bsk-(?:(?:proj-|svcacct-))?[A-Za-z0-9_-]{20,}','[API credential removed]',text)

def sanitize_event(update):
    if not isinstance(update,dict) or type(update.get('update_id')) is not int or not 0<=update['update_id']<2**63:
        raise ValueError('Evento Telegram inválido.')
    allowed={'message','edited_message','callback_query','my_chat_member','chat_member'}
    if len(set(update)&allowed)!=1 or set(update)-allowed-{'update_id','_security_rejected'}:raise ValueError('Tipo de evento Telegram não admitido.')
    if update.get('_security_rejected') not in {None,'credential_redacted'}:raise ValueError('Marcador de segurança inválido.')
    changed=False
    def clean(value,depth=0):
        nonlocal changed
        if depth>14:raise ValueError('Evento Telegram excede o limite de estrutura.')
        if isinstance(value,dict):
            if len(value)>100:raise ValueError('Evento Telegram muito extenso.')
            return {str(k):clean(v,depth+1) for k,v in value.items()}
        if isinstance(value,list):
            if len(value)>128:raise ValueError('Evento Telegram muito extenso.')
            return [clean(v,depth+1) for v in value]
        if isinstance(value,str):
            result=redact(value);changed|=result!=value;return result
        if value is None or type(value) in {bool,int,float}:return value
        raise ValueError('Valor de evento não admitido.')
    result=clean(update)
    if len(json.dumps(result,ensure_ascii=False).encode())>256000:raise ValueError('Evento Telegram muito grande.')
    if changed:result['_security_rejected']='credential_redacted'
    return result

def forwarded(message):
    return bool(message.get('sender_chat') or message.get('forward_origin') or message.get('forward_from') or message.get('forward_from_chat') or message.get('is_automatic_forward'))

def active_member(member):
    return member.get('status') in {'creator','administrator','member','restricted'} and member.get('is_member') is not False
