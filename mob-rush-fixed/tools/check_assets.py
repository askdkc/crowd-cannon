#!/usr/bin/env python3
"""Validate packaged references and actual GLB containers; no GPU/browser claim."""
from pathlib import Path
from html.parser import HTMLParser
import hashlib, json, re, struct
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
checks = []
def check(name, condition, detail=None):
    checks.append({'name': name, 'passed': bool(condition), **({'detail': detail} if detail is not None else {})})
def local_ref(owner, reference):
    value = reference.strip().strip('\"\'')
    parsed = urlsplit(value)
    if parsed.scheme or parsed.netloc or not parsed.path or value.startswith('#'):
        return
    target = ROOT / parsed.path.lstrip('/') if parsed.path.startswith('/') else owner.parent / parsed.path
    if target.is_dir(): target = target / 'index.html'
    check(f'reference:{owner.relative_to(ROOT)}:{value}', target.is_file())

class References(HTMLParser):
    def __init__(self, owner): super().__init__(); self.owner = owner
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ('src', 'href'):
            if key in attrs: local_ref(self.owner, attrs[key])

for owner in sorted(ROOT.glob('*.html')):
    References(owner).feed(owner.read_text())
for owner in sorted((ROOT/'assets').glob('*.css')):
    for ref in re.findall(r'url\(([^)]+)\)', owner.read_text()): local_ref(owner, ref)
for owner in sorted((ROOT/'assets').glob('*.js')):
    text = owner.read_text()
    for ref in re.findall(r'(?:from\s*|import\s*)["\'](\.[^"\']+)["\']', text): local_ref(owner, ref)
    for ref in re.findall(r'new URL\([`"\']([^`"\']+)[`"\'],\s*import\.meta\.url\)', text): local_ref(owner, ref)

models = []
for filename in sorted((ROOT/'assets/models').glob('*.glb')):
    data = filename.read_bytes(); magic, version, declared = struct.unpack_from('<III', data)
    check(f'GLB header:{filename.name}', magic == 0x46546c67 and version == 2 and declared == len(data))
    chunks = []; offset = 12
    while offset < len(data):
        size, kind = struct.unpack_from('<II', data, offset)
        check(f'GLB chunk bounds:{filename.name}:{offset}', offset + 8 + size <= len(data) and size % 4 == 0)
        chunks.append((kind, data[offset+8:offset+8+size])); offset += 8 + size
    document = json.loads(chunks[0][1].decode('utf-8').rstrip(' \0'))
    bins = [content for kind, content in chunks if kind == 0x004e4942]
    check(f'GLB embedded buffer:{filename.name}', bool(bins) and all('uri' not in buffer for buffer in document.get('buffers', [])))
    binary = bins[0]
    for i, view in enumerate(document.get('bufferViews', [])):
        check(f'bufferView:{filename.name}:{i}', view.get('buffer',0) == 0 and view.get('byteOffset',0) + view['byteLength'] <= len(binary))
    names = [node.get('name','') for node in document.get('nodes', [])]
    clips = [animation.get('name','') for animation in document.get('animations', [])]
    if filename.stem == 'boss_skeleton':
        check('Skeleton actual animation contract', set(['idle','windup','slam','recover','death']).issubset(clips))
        check('Skeleton actual weapon pivot contract', 'WeaponAnchor' in names)
    models.append({'file': str(filename.relative_to(ROOT)), 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest(), 'nodes': names, 'animations': clips})
check('25 supplied models retained', len(models) == 25)
manifest_file = ROOT/'qa/original-file-manifest.json'
if manifest_file.is_file():
    manifest = json.loads(manifest_file.read_text())
    for original in manifest['files']:
        name = original['path']
        if name.startswith(('assets/models/', 'fonts/', 'art/')) or name.endswith('.mp3') or name in ['LICENSE', 'assets/WorldLabels-D45QKlU7.js']:
            target = ROOT/name
            check(f'original bytes preserved:{name}', target.is_file() and hashlib.sha256(target.read_bytes()).hexdigest() == original['sha256'])
report = {'scope': 'Filesystem references, GLB binary structure/animation names, and exact supplied asset preservation. Does not validate pixels, sound output, browser fetch, or GPU.', 'checks': checks, 'models': models, 'passed': all(x['passed'] for x in checks)}
(ROOT/'qa').mkdir(exist_ok=True)
(ROOT/'qa/assets-verification.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
print(json.dumps({'passed':report['passed'], 'checks':len(checks), 'models':len(models), 'failures':[x for x in checks if not x['passed']]}, ensure_ascii=False))
raise SystemExit(0 if report['passed'] else 1)
