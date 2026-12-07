#!/usr/bin/env python3
"""Small self-contained renderer for the accompanying Markdown report files."""
from pathlib import Path
import html,re
ROOT=Path(__file__).resolve().parents[1]
def inline(text):
    text=html.escape(text)
    text=re.sub(r'`([^`]+)`',r'<code>\1</code>',text)
    text=re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',text)
    return re.sub(r'\[([^\]]+)\]\(([^)]+)\)',r'<a href="\2">\1</a>',text)
def render(text):
    lines=text.splitlines();out=[];i=0
    while i<len(lines):
        line=lines[i]
        if not line.strip():i+=1;continue
        if line.startswith('```'):
            code=[];i+=1
            while i<len(lines) and not lines[i].startswith('```'):code.append(lines[i]);i+=1
            out.append('<pre><code>'+html.escape('\n'.join(code))+'</code></pre>');i+=1;continue
        if line.startswith('#'):
            level=len(line)-len(line.lstrip('#'));out.append(f'<h{level}>'+inline(line[level:].strip())+f'</h{level}>');i+=1;continue
        if line.startswith('|'):
            rows=[]
            while i<len(lines) and lines[i].startswith('|'):
                cells=[x.strip() for x in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r':?-+:?',x) for x in cells):rows.append(cells)
                i+=1
            out.append('<table>'+''.join('<tr>'+''.join(('<th>' if n==0 else '<td>')+inline(c)+('</th>' if n==0 else '</td>') for c in row)+'</tr>' for n,row in enumerate(rows))+'</table>');continue
        if re.match(r'^(?:- |\d+\. )',line):
            ordered=bool(re.match(r'^\d+\.',line));tag='ol' if ordered else 'ul';items=[]
            while i<len(lines) and re.match(r'^(?:- |\d+\. )',lines[i]):
                items.append('<li>'+inline(re.sub(r'^(?:- |\d+\. )','',lines[i]))+'</li>');i+=1
            out.append('<'+tag+'>'+''.join(items)+'</'+tag+'>');continue
        para=[]
        while i<len(lines) and lines[i].strip() and not re.match(r'^(?:#|\||```|- |\d+\. )',lines[i]):para.append(lines[i]);i+=1
        out.append('<p>'+inline(' '.join(para))+'</p>')
    return '\n'.join(out)
style=':root{color-scheme:light;font:16px/1.8 system-ui,sans-serif;color:#1c2934;background:#f4f6f8}body{max-width:1100px;margin:0 auto;padding:36px 22px}header{padding:24px 0;border-bottom:4px solid #e3ad35}h1{font-size:1.8rem;line-height:1.3}h2{margin-top:2.5rem}section{padding:24px 0}table{border-collapse:collapse;display:block;overflow-x:auto;width:100%;font-size:.92rem}th,td{padding:10px 14px;border:1px solid #bdc8d0;text-align:left}th{background:#dfe7ed}code{font-size:.9em;overflow-wrap:anywhere}pre{background:#e5eaf0;padding:16px;overflow:auto}a{color:#174d9b}li{margin:6px 0}.notice{background:#fff2c9;border-left:5px solid #d79918;padding:14px 18px}'
header='<header><h1>MOB RUSH 実装修正レビュー</h1><p>提供されたブラウザ版を基に、実コードと素材を修正・検査した記録。</p><p class="notice">戦闘・UI関数・Three.jsの描画データは自動検査済み。ブラウザーでの確認結果は <a href="qa/PLAYCHECK.md">プレイ記録</a> に収録。</p><nav><a href="README.md">起動方法</a> · <a href="CODEX_HANDOFF.md">Codex引き継ぎ</a> · <a href="docs/MANUAL_QA.md">実機確認項目</a></nav></header>'
body=''.join('<section>'+render((ROOT/name).read_text())+'</section>' for name in ['CHANGES.md','VERIFICATION.md','SPEC.md'])
(ROOT/'REVIEW.html').write_text('<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MOB RUSH 実装修正レビュー</title><style>'+style+'</style></head><body>'+header+body+'</body></html>')
print('Built REVIEW.html')
