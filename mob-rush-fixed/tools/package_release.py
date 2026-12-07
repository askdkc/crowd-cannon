#!/usr/bin/env python3
"""Package the already-tested static game and verify every archived byte."""
from pathlib import Path
import argparse,hashlib,tarfile,gzip,json,io
parser=argparse.ArgumentParser();parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1]);parser.add_argument('--output',required=True,type=Path)
args=parser.parse_args();root=args.root.resolve();output=args.output.resolve()
assert root.is_dir() and not output.is_relative_to(root), 'Archive must be outside the package root'
files=sorted(p for p in root.rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.name not in ['MANIFEST.json','checksums.sha256'])
assert not any(p.is_symlink() for p in files), 'Archive physical files, not links'
sha=lambda data:hashlib.sha256(data).hexdigest()
manifest={'format':'mob-rush-repaired-static-game','entry':'index.html','stage2Entry':'stage-2.html','runtime':'browser / supplied Three.js bundle','files':[{'path':str(p.relative_to(root)),'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())} for p in files]}
(root/'MANIFEST.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
files.append(root/'MANIFEST.json');files.sort()
(root/'checksums.sha256').write_text(''.join(sha(p.read_bytes())+'  '+str(p.relative_to(root))+'\n' for p in files))
files.append(root/'checksums.sha256');files.sort();output.parent.mkdir(parents=True,exist_ok=True)
with output.open('wb') as raw,gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0) as compressed,tarfile.open(fileobj=compressed,mode='w') as tar:
    for p in files:
        info=tarfile.TarInfo('mob-rush-fixed/'+p.relative_to(root).as_posix());data=p.read_bytes()
        info.size=len(data);info.mtime=0;info.mode=0o644;info.uid=info.gid=0;info.uname=info.gname=''
        tar.addfile(info,io.BytesIO(data))
with tarfile.open(output,'r:gz') as tar:
    members=tar.getmembers();assert len(members)==len(files)
    for member,p in zip(members,files):
        assert member.isfile() and member.name=='mob-rush-fixed/'+p.relative_to(root).as_posix()
        assert tar.extractfile(member).read()==p.read_bytes(),member.name
archive_sha=sha(output.read_bytes());Path(str(output)+'.sha256').write_text(archive_sha+'  '+output.name+'\n')
result={'archive':str(output),'bytes':output.stat().st_size,'sha256':archive_sha,'files':len(files),'allMembersReadBackAndMatched':True}
print(json.dumps(result,ensure_ascii=False))
