"""Small Bot API client. Credential values never enter persisted events or errors."""
import json
from pathlib import Path
import re
import secrets
import os
import tempfile
import time
import urllib.error
import urllib.request

METHODS={'getMe','getWebhookInfo','getUpdates','getChat','getChatMember','getChatMemberCount','getChatAdministrators','getFile','sendMessage','sendDocument','sendPhoto','editMessageText','editMessageReplyMarkup','answerCallbackQuery','createForumTopic','editGeneralForumTopic','setMyCommands','setChatDescription'}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):raise TelegramError(302)


class TelegramError(RuntimeError):
    def __init__(self, code, retry_after=None):
        self.code = int(code)
        self.retry_after = retry_after
        super().__init__(f'Telegram recusou a operação (código {self.code}).')


def credential(config):
    path = Path(config['credentialFile']).expanduser()
    key = config.get('credentialKey', 'ALERT_TELEGRAM_BOT_TOKEN')
    values = {}
    for line in path.read_text(encoding='utf-8-sig').splitlines():
        match = re.match(r'^\s*(?:export\s+)?([A-Z_0-9]+)\s*=\s*(.*?)\s*$', line)
        if match:
            value = match[2]
            if value.startswith(('"', "'")) and value[-1:] == value[:1]: value = value[1:-1]
            values[match[1]] = value
    token = values.get(key, '')
    if not re.fullmatch(r'\d+:[A-Za-z0-9_-]{20,}', token):
        raise ValueError('Credencial do bot ausente ou inválida no cofre configurado.')
    return token, values


class TelegramClient:
    def __init__(self, config): self.config = config

    def open(self, request, timeout=35):
        # An environment proxy or an HTTP redirect must not change the destination.
        from urllib.parse import urlsplit
        url=urlsplit(request.full_url if isinstance(request,urllib.request.Request) else request)
        if url.scheme!='https' or url.hostname!='api.telegram.org' or url.port not in {None,443} or url.username or url.password:raise ValueError('Destino Telegram não autorizado.')
        return urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect()).open(request,timeout=timeout)

    def call(self, method, payload=None, timeout=35):
        if method not in METHODS: raise ValueError('Método Telegram não autorizado.')
        token, _ = credential(self.config)
        request = urllib.request.Request('https://api.telegram.org/bot'+token+'/'+method,
            json.dumps(payload or {}).encode(), {'Content-Type': 'application/json'}, method='POST')
        try:
            with self.open(request,timeout=timeout) as response:
                raw=response.read(2*1024*1024+1)
                if len(raw)>2*1024*1024:raise TelegramError(413)
                data=json.loads(raw)
        except urllib.error.HTTPError as error:
            try: data = json.loads(error.read(65536))
            except Exception: data = {}
            raise TelegramError(error.code, data.get('parameters', {}).get('retry_after')) from None
        except Exception:
            raise TelegramError(0) from None
        if not data.get('ok'): raise TelegramError(data.get('error_code', 0), data.get('parameters', {}).get('retry_after'))
        return data['result']

    def download(self, file_id, target, limit=8*1024*1024):
        if not isinstance(file_id,str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,512}',file_id):raise ValueError('Referência de arquivo Telegram inválida.')
        if type(limit) is not int or not 0<limit<=20*1024*1024:raise ValueError('Limite de download inválido.')
        info = self.call('getFile', {'file_id': file_id})
        declared=info.get('file_size')
        if declared is not None and (type(declared) is not int or declared<0 or declared>limit):raise ValueError('Anexo acima do limite de download ou tamanho inválido.')
        remote = info.get('file_path', '')
        if not re.fullmatch(r'[A-Za-z0-9_-]+(?:/[A-Za-z0-9_.-]+)+', remote) or '..' in remote.split('/'): raise ValueError('Caminho Telegram inválido.')
        token, _ = credential(self.config)
        target=Path(target)
        if target.is_symlink():raise ValueError('Destino de download inválido.')
        temporary=None;size=0;deadline=time.monotonic()+45
        try:
            with self.open('https://api.telegram.org/file/bot'+token+'/'+remote,timeout=15) as response:
                with tempfile.NamedTemporaryFile(dir=target.parent,prefix='telegram-',suffix='.part',delete=False) as stream:
                    temporary=Path(stream.name)
                    while True:
                        if time.monotonic()>deadline:raise TelegramError(408)
                        chunk=response.read(min(65536,limit-size+1))
                        if not chunk:break
                        size+=len(chunk)
                        if size>limit:raise ValueError('Anexo acima do limite de download.')
                        stream.write(chunk)
                    stream.flush();os.fsync(stream.fileno())
            if size==0 or declared is not None and size!=declared:raise ValueError('Download incompleto ou tamanho divergente.')
            os.replace(temporary,target);temporary=None
            return size
        except (ValueError,TelegramError):raise
        except Exception:raise TelegramError(0) from None
        finally:
            if temporary:temporary.unlink(missing_ok=True)

    def upload(self, method, payload, path):
        if method not in {'sendDocument','sendPhoto'}:raise ValueError('Envio de arquivo não autorizado.')
        path=Path(path)
        if not path.is_file() or path.stat().st_size>8*1024*1024:raise ValueError('Arquivo indisponível ou acima de 8 MiB para envio pelo bot.')
        token,_=credential(self.config);boundary='village-'+secrets.token_hex(16)
        chunks=[]
        for key,value in payload.items():
            if not re.fullmatch(r'[a-z_]+',key):raise ValueError('Campo de envio inválido.')
            chunks.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n'.encode()+str(value).encode()+b'\r\n')
        field='photo' if method=='sendPhoto' else 'document';name=re.sub(r'[^A-Za-z0-9_.-]','_',path.name)
        chunks.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{field}"; filename="{name}"\r\nContent-Type: application/octet-stream\r\n\r\n'.encode()+path.read_bytes()+f'\r\n--{boundary}--\r\n'.encode())
        request=urllib.request.Request('https://api.telegram.org/bot'+token+'/'+method,b''.join(chunks),{'Content-Type':'multipart/form-data; boundary='+boundary},method='POST')
        try:
            with self.open(request,timeout=45) as response:
                raw=response.read(2*1024*1024+1)
                if len(raw)>2*1024*1024:raise TelegramError(413)
                data=json.loads(raw)
        except urllib.error.HTTPError as error:raise TelegramError(error.code) from None
        except Exception:raise TelegramError(0) from None
        if not data.get('ok'):raise TelegramError(data.get('error_code',0))
        return data['result']
