"""Skill Knowledge Base village adapter. Service keys never enter browser/model context."""
import hashlib,hmac,json,re,secrets,time,urllib.request,urllib.error
from pathlib import Path
from urllib.parse import urlencode

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

class KnowledgeClient:
    def __init__(self,path):self.path=Path(path)
    def request(self,path,params=None,data=None,binary=False):
        if not self.path.is_file():return {'available':False,'reason':'knowledge_base_not_configured'}
        config=json.loads(self.path.read_text(encoding='utf-8'));base=config['url']
        if not re.fullmatch(r'http://127\.0\.0\.1:\d{2,5}',base):raise ValueError('Knowledge Base deve usar o serviço privado em loopback.')
        target='/api/'+path+('?' + urlencode(params) if params else '');raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode() if data is not None else b'';method='POST' if data is not None else 'GET';at=str(int(time.time()));nonce=secrets.token_hex(16)
        signature=hmac.new(config['key'].encode(),(method+'\n'+target+'\n'+at+'\n'+nonce+'\n').encode()+raw,hashlib.sha256).hexdigest()
        headers={'X-KB-Client':config['client'],'X-KB-Time':at,'X-KB-Nonce':nonce,'X-KB-Signature':signature,'Content-Type':'application/json'}
        request=urllib.request.Request(base+target,data=raw if data is not None else None,method=method,headers=headers)
        try:
            with urllib.request.build_opener(NoRedirect()).open(request,timeout=20) as response:
                limit=97*1024*1024 if binary else 1024*1024;payload=response.read(limit+1)
                if len(payload)>limit:raise ValueError('Resposta da biblioteca excedeu o limite.')
                return payload if binary else json.loads(payload)
        except (urllib.error.URLError,TimeoutError):raise ValueError('Biblioteca indisponível ou pedido fora do escopo; a fonte e as propostas foram preservadas.') from None
    def summary(self):return self.request('summary')
    def search(self,query='',kind='',offset=0):return self.request('search',{'q':query,'kind':kind,'offset':offset})
    def item(self,id,offset=0):return self.request('item',{'id':id,'offset':offset})
    def download(self,id):return self.request('download',{'id':id},binary=True)
    def proposals(self,scope):return self.request('proposals',{'scope':scope})
    def propose(self,scope,id,version,body):return self.request('proposals',data={'scope':scope,'id':id,'version':version,'body':body})
    def dispatch(self,endpoint,query,scope,data=None):
        get=lambda key,default='':query.get(key,[default])[0]
        if data is not None:
            if endpoint!='/proposals':raise ValueError('Operação de conhecimento não permitida.')
            return self.propose(scope,data['id'],data['version'],data['body'])
        if endpoint in {'','/summary'}:return self.summary()
        if endpoint=='/search':return self.search(get('q'),get('kind'),int(get('offset','0')))
        if endpoint=='/item':return self.item(get('id'),int(get('offset','0')))
        if endpoint=='/download':return self.download(get('id'))
        if endpoint=='/proposals':return self.proposals(scope)
        raise ValueError('Rota de conhecimento desconhecida.')
