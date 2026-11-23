"""Private quarantine, durable versions and explicit V01–V20 rule results."""
import hashlib,json,os,secrets,subprocess,sys,time
from pathlib import Path
from domain import enc,stamp,identifier

ALLOWED={'.txt','.md','.docx','.pdf','.jpg','.jpeg','.png','.webp','.heic','.heif'}
MAX_BYTES=20*1024*1024
class FileService:
    def __init__(self,store,scanner=None):self.store=store;self.scanner=scanner or self.scan
    def scan(self,path):
        if os.name!='nt':
            from linux_validation import scan
            return scan(path,self.store)
        defender=Path(os.environ.get('ProgramFiles','C:/Program Files'))/'Windows Defender/MpCmdRun.exe'
        if not defender.is_file():return {'state':'unavailable','tool':'Defender','blocking':True}
        try:
            meta={}
            status=subprocess.run(['powershell','-NoProfile','-Command','Get-MpComputerStatus | Select-Object AMEngineVersion,AntivirusSignatureVersion,AntivirusSignatureLastUpdated | ConvertTo-Json -Compress'],capture_output=True,text=True,timeout=15,creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
            if status.returncode==0:meta=json.loads(status.stdout)
            r=subprocess.run([str(defender),'-Scan','-ScanType','3','-File',str(path),'-DisableRemediation'],capture_output=True,timeout=90,creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
            return {'state':'clean' if r.returncode==0 else 'threat_or_scan_error','tool':'Microsoft Defender custom scan / DisableRemediation','exitCode':r.returncode,'blocking':r.returncode!=0,'engine':meta}
        except (OSError,subprocess.TimeoutExpired):return {'state':'unavailable','tool':'Defender','blocking':True}
    def ingest(self,case_id,name,raw,source,metadata=None,previous=None):
        identifier(case_id)
        if not isinstance(raw,bytes) or not 0<len(raw)<=MAX_BYTES:raise ValueError('Arquivo vazio ou maior que 20 MiB; usar recebimento assistido.')
        name=Path(name.replace('\\','/')).name[:200];extension=Path(name).suffix.lower()
        if extension not in ALLOWED:raise ValueError('Tipo fora do canal normal; não será executado ou extraído.')
        id=secrets.token_hex(16);folder=self.store.root/'cases'/case_id/'quarantine';folder.mkdir(parents=True,exist_ok=True)
        path=folder/(id+extension);sha=hashlib.sha256(raw).hexdigest()
        if sum(p.stat().st_size for p in self.store.root.rglob('*') if p.is_file())+len(raw)>2*1024**3:raise ValueError('Orçamento privado de armazenamento atingido.')
        with self.store.db() as db:
            case=self.store.case(db,case_id)
            if source.get('actor')!='operator' and str(source.get('actor')) not in json.loads(case['members']):raise ValueError('Origem sem ator autorizado para esta participação.')
            if case['state'] in {'captured','closed'}:raise ValueError('Coleta encerrada; reabrir antes de adicionar versões.')
            version=1
            if previous:
                old=db.execute('SELECT * FROM materials WHERE id=? AND case_id=?',(previous,case_id)).fetchone()
                if not old:raise ValueError('Versão anterior pertence a outro caso ou não existe.')
                version=old['version']+1
            duplicate=db.execute('SELECT id FROM materials WHERE case_id=? AND sha=?',(case_id,sha)).fetchone()
            with path.open('xb') as f:f.write(raw);f.flush();os.fsync(f.fileno())
            if hashlib.sha256(path.read_bytes()).hexdigest()!=sha:raise ValueError('Integridade após gravação falhou.')
            # Quarantine entry is durable before external validation starts.
            report={'schemaVersion':1,'ruleVersion':'i005-1','id':id,'case':case_id,'sha256':sha,'bytes':len(raw),'filename':name,'source':source,'started':stamp(),'rules':[{'id':f'V{i:02}','state':'not_executed','blocking':True} for i in range(1,21)],'tools':[]}
            db.execute('INSERT INTO materials VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',(id,case_id,version,previous,name,sha,len(raw),str(path.relative_to(self.store.root)),enc(source),enc(report),enc(metadata or {}),'quarantine',stamp()))
        scan=self.scanner(path);parsed={}
        if scan['state']=='clean':
            try:
                if os.name!='nt':
                    from linux_validation import parse
                    parsed=parse(path,self.store)
                else:
                    r=subprocess.run([sys.executable,'-X','utf8',str(Path(__file__).with_name('validator_worker.py')),str(path)],capture_output=True,timeout=35,creationflags=subprocess.CREATE_NO_WINDOW)
                    if len(r.stdout)>600000:raise ValueError('Parser excedeu o limite de resposta.')
                    parsed=json.loads(r.stdout)
            except (OSError,ValueError,subprocess.TimeoutExpired):parsed={'error':'parser_unavailable_or_limit'}
        def rule(i,state,blocking=False,**evidence):report['rules'][i-1]={'id':f'V{i:02}','version':1,'state':state,'blocking':blocking,**evidence}
        rule(1,'pass',actor=source.get('actor'),case=case_id);rule(2,'pass',bytes=len(raw),limit=MAX_BYTES);rule(3,'pass',sha256=sha)
        rule(4,'pass' if parsed.get('opened') else 'not_executed',not parsed.get('opened'),extension=extension)
        rule(5,'pass' if scan['state']=='clean' else 'not_executed' if scan['state']=='unavailable' else 'inconclusive',scan['state']!='clean',scanner=scan)
        rule(6,'pass' if parsed.get('opened') else 'not_executed',not parsed.get('opened'),error=parsed.get('error'),timeoutSeconds=35)
        rule(7,'fail' if parsed.get('active') else 'pass' if parsed.get('opened') else 'not_executed',bool(parsed.get('active')) or not parsed.get('opened'))
        rule(8,'warning' if duplicate else 'pass',duplicateOf=duplicate['id'] if duplicate else None)
        image=parsed.get('kind')=='image';measure=parsed.get('measures',{});minpixels=json.loads(case['config'])['minPixels']
        rule(9,'pass' if image else 'not_applicable',measurements=measure)
        rule(10,'pass' if image and measure.get('width',0)>=minpixels[0] and measure.get('height',0)>=minpixels[1] else 'warning' if image else 'not_applicable',intendedUse='digital editorial / review crop',minimumPixels=minpixels)
        rule(11,'inconclusive' if image else 'not_applicable',reason='Visual editorial review; no invented blur score.')
        rule(12,'warning' if measure.get('gpsPresent') else 'pass' if image else 'not_applicable',originalPrivate=True,publicDerivativeStripped=image)
        rule(13,'pass' if image and all((metadata or {}).get(k) for k in ['author','subjects','context','origin','rights']) else 'warning' if image else 'not_applicable',reason='Credits are checked again at final submission.')
        rule(14,'not_executed',reason='Purpose-specific permission checked against current content digest at submission.')
        rule(15,'pass' if parsed.get('coverage')=='complete' else 'warning' if parsed.get('text') else 'not_applicable' if image else 'not_executed',not image and parsed.get('coverage')!='complete',coverage=parsed.get('coverage'),measurements=measure)
        for i in [16,17]:rule(i,'not_executed',reason='Editorial verification by the team; not a technical file verdict.')
        rule(18,'pass',publiclyServed=False);rule(19,'pass',fileVersion=version,previous=previous)
        usable=not any(r['blocking'] for r in report['rules'][:7]+[report['rules'][14]])
        rule(20,'not_executed',reason='Case-level final check runs separately.')
        report.update(kind=parsed.get('kind','unknown'),measures=measure,scanner=scan,finished=stamp(),technicalStatus='usable' if usable else 'blocked',editorialApproval=False)
        if parsed.get('text'):
            textpath=path.with_suffix('.extracted.txt');textpath.write_text(parsed['text'],encoding='utf-8');report['textDerivative']={'path':str(textpath.relative_to(self.store.root)),'sha256':hashlib.sha256(textpath.read_bytes()).hexdigest(),'coverage':parsed.get('coverage')}
        with self.store.db() as db:
            db.execute('UPDATE materials SET report=?,status=? WHERE id=?',(enc(report),'usable' if usable else 'blocked',id))
            db.execute('UPDATE cases SET revision=revision+1,updated=? WHERE id=?',(stamp(),case_id));self.store.event(db,case_id,'file_validation',source.get('actor','operator'),{'material':id,'status':report['technicalStatus'],'sha256':sha})
        return {'id':id,'status':report['technicalStatus'],'report':report}
