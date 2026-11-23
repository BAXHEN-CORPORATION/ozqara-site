"""Linux file checks have no network or access to case/village credentials."""
import hashlib,json,os,shutil,signal,subprocess,sys,tempfile,time
from pathlib import Path

BINARY=Path('/opt/cut-engine/codex/0.170.0/bin/codex')

def sandbox(command,workspace,read_paths,timeout):
    if not BINARY.is_file():raise OSError('Validation sandbox unavailable')
    filesystem={':root':'deny',':minimal':'read',':slash_tmp':'deny',str(Path(sys.prefix).resolve()):'read',str(BINARY.resolve().parent.parent):'read'}
    filesystem.update({str(Path(p).resolve()):'read' for p in read_paths})
    values=['default_permissions="ozqara_files"','permissions.ozqara_files.extends=":workspace"',
            'permissions.ozqara_files.network.enabled=false',
            'permissions.ozqara_files.filesystem={'+','.join(json.dumps(k)+'='+json.dumps(v) for k,v in filesystem.items())+'}']
    # Regular files plus RLIMIT_FSIZE bound hostile output before it reaches
    # parent memory. A separate process group permits complete timeout cleanup.
    args=['/usr/bin/prlimit','--fsize=4194304','--',str(BINARY),'sandbox',*[part for v in values for part in ['-c',v]],'-P','ozqara_files','-C',str(workspace),'--',*command]
    with tempfile.TemporaryFile() as output,tempfile.TemporaryFile() as error:
        process=subprocess.Popen(args,stdout=output,stderr=error,start_new_session=True,
                                 env={'PATH':'/usr/bin:/bin','HOME':str(workspace),'TMPDIR':str(workspace),'LANG':'C.UTF-8'})
        try:process.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            if os.getpgid(process.pid)==process.pid:os.killpg(process.pid,signal.SIGKILL)
            process.wait();raise
        output.seek(0);error.seek(0)
        return subprocess.CompletedProcess(args,process.returncode,output.read(600001),error.read(65536))

def scan(path,store):
    signatures=Path('/var/lib/clamav');daily=[p for p in [signatures/'daily.cld',signatures/'daily.cvd'] if p.is_file()]
    if not Path('/usr/bin/clamscan').is_file() or not daily or time.time()-max(p.stat().st_mtime for p in daily)>72*3600:
        return {'state':'unavailable','tool':'ClamAV','blocking':True,'reason':'scanner_or_recent_signatures_unavailable'}
    try:
        jobs=store.root/'validation-jobs';jobs.mkdir(mode=0o700,exist_ok=True)
        with tempfile.TemporaryDirectory(dir=jobs) as job:
            result=sandbox(['/usr/bin/prlimit','--as=1610612736','--cpu=45','--','/usr/bin/clamscan','--no-summary','--stdout','--infected','--max-filesize=20M','--max-scansize=64M','--max-files=400','--max-recursion=16','--alert-exceeds-max=yes','--alert-encrypted=yes','--',str(path)],Path(job),[path,signatures],90)
        return {'state':'clean' if result.returncode==0 else 'threat_or_scan_error','tool':'ClamAV / isolated namespace / no remediation','blocking':result.returncode!=0,'exitCode':result.returncode,'signatureFreshnessBasis':'daily database file mtime','signatureMtime':max(p.stat().st_mtime for p in daily),'networkEnabled':False}
    except (OSError,subprocess.TimeoutExpired):return {'state':'unavailable','tool':'ClamAV sandbox','blocking':True}

def parse(path,store):
    jobs=store.root/'validation-jobs';jobs.mkdir(mode=0o700,exist_ok=True)
    worker=Path(__file__).with_name('validator_worker.py')
    with tempfile.TemporaryDirectory(dir=jobs) as job:
        isolated=Path(job);source=isolated/('input'+path.suffix)
        shutil.copyfile(path,source);original=hashlib.sha256(source.read_bytes()).digest()
        result=sandbox([sys.executable,'-X','utf8',str(worker),str(source)],isolated,[worker],35)
        if len(result.stdout)>600000 or result.returncode or hashlib.sha256(source.read_bytes()).digest()!=original:
            raise ValueError('Isolated parser rejected the file or exceeded its limit')
        parsed=json.loads(result.stdout)
        preview=source.with_suffix('.preview.jpg')
        if parsed.get('kind')=='image' and parsed.get('opened') and preview.is_file() and not preview.is_symlink():
            if preview.stat().st_size>4*1024*1024:raise ValueError('Preview exceeds limit')
            shutil.copyfile(preview,path.with_suffix('.preview.jpg'))
        return parsed
