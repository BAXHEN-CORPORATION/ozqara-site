"""Bounded, non-executing parser. Called with a generated private path only."""
import json,sys,zipfile,re
from pathlib import Path
try:
    import resource
    resource.setrlimit(resource.RLIMIT_AS,(768*1024*1024,768*1024*1024))
    resource.setrlimit(resource.RLIMIT_CPU,(20,20))
except ImportError:pass

def inspect(path):
    p=Path(path);extension=p.suffix.lower();raw=p.read_bytes();result={'kind':'unknown','active':False,'opened':False,'measures':{},'warnings':[]}
    if extension in {'.txt','.md'}:
        if b'\x00' in raw:raise ValueError('binary_text')
        text=raw.decode('utf-8-sig');result.update(kind='text',opened=True,text=text[:100000],coverage='complete' if len(text)<=100000 else 'partial');result['measures']['words']=len(text.split())
    elif extension=='.docx':
        if not raw.startswith(b'PK'):raise ValueError('signature_mismatch')
        import xml.etree.ElementTree as ET
        with zipfile.ZipFile(p) as z:
            members=z.infolist()
            if len(members)>400 or sum(m.file_size for m in members)>32*1024*1024:raise ValueError('archive_expansion_limit')
            for m in members:
                name=m.filename.lower()
                if m.flag_bits&1 or m.file_size>8*1024*1024 or m.file_size/max(m.compress_size,1)>120:raise ValueError('unsafe_zip_member')
                if '..' in Path(name).parts or name.startswith(('/','\\')) or ':' in name:raise ValueError('unsafe_zip_path')
                if any(v in name for v in ['vbaproject','embeddings/','activex/','customui/']):result['active']=True
                if name.endswith(('.xml','.rels')):
                    content=z.read(m)
                    if b'<!DOCTYPE' in content.upper() or b'<!ENTITY' in content.upper():raise ValueError('xml_entities')
                    if name.endswith('.rels') and re.search(br'TargetMode\s*=\s*[\x22\x27]External',content,re.I):result['active']=True
            doc=z.read('word/document.xml');root=ET.fromstring(doc);text=' '.join(n.text or '' for n in root.iter() if n.tag.endswith('}t'))
        result.update(kind='docx',opened=True,text=text[:100000],coverage='complete' if len(text)<=100000 else 'partial');result['measures']['words']=len(text.split())
    elif extension=='.pdf':
        if not raw.startswith(b'%PDF-'):raise ValueError('signature_mismatch')
        from pypdf import PdfReader
        r=PdfReader(p,strict=True)
        if r.is_encrypted:raise ValueError('encrypted_document')
        if len(r.pages)>100:raise ValueError('page_limit')
        seen=set();objects=[r.trailer];active={'/JS','/JavaScript','/OpenAction','/AA','/Launch','/EmbeddedFiles','/RichMedia','/XFA','/SubmitForm','/URI'}
        while objects:
            item=objects.pop()
            if hasattr(item,'get_object'):item=item.get_object()
            if id(item) in seen:continue
            seen.add(id(item))
            if len(seen)>50000:raise ValueError('object_limit')
            if isinstance(item,dict):
                if active.intersection(str(k) for k in item):result['active']=True
                objects.extend(item.values())
            elif isinstance(item,list):objects.extend(item)
        texts=[];complete=True
        for page in r.pages:
            text=page.extract_text() or '';texts.append(text)
            if not text.strip():complete=False
            if sum(map(len,texts))>100000:complete=False;break
        result.update(kind='pdf',opened=True,text='\n'.join(texts)[:100000],coverage='complete' if complete and len(texts)==len(r.pages) else 'partial');result['measures']['pages']=len(r.pages)
    elif extension in {'.jpg','.jpeg','.png','.webp'}:
        from PIL import Image,ImageOps
        Image.MAX_IMAGE_PIXELS=25000000
        with Image.open(p) as im:
            if im.width*im.height>25000000 or getattr(im,'n_frames',1)>1:raise ValueError('image_resource_limit')
            expected={'.jpg':'JPEG','.jpeg':'JPEG','.png':'PNG','.webp':'WEBP'}[extension]
            if im.format!=expected:raise ValueError('signature_mismatch')
            im.verify()
        with Image.open(p) as im:
            exif=im.getexif();gps=bool(exif.get(34853));im=ImageOps.exif_transpose(im);im.load()
            result.update(kind='image',opened=True);result['measures'].update(width=im.width,height=im.height,mode=im.mode,gpsPresent=gps)
            # Separate derivative; no EXIF/ICC/XMP copied.
            im.thumbnail((1400,1400));im.convert('RGB').save(p.with_suffix('.preview.jpg'),'JPEG',quality=88)
    elif extension in {'.heic','.heif'}:result['warnings'].append('heif_decoder_not_configured')
    else:raise ValueError('unsupported_type')
    return result

if __name__=='__main__':
    try:print(json.dumps(inspect(sys.argv[1]),ensure_ascii=False))
    except Exception as exc:print(json.dumps({'error':type(exc).__name__+':'+str(exc)[:200]}));sys.exit(2)
