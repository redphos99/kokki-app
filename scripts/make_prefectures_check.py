"""都道府県の一覧（確認用のページ）を作るスクリプト。標準ライブラリだけで動く。

使い方: python -I scripts/make_prefectures_check.py
入力: src/data/prefectures.json、src/data/prefecture-shapes.json、scripts/prefecture_sources.json
出力: prefectures-check.html（Git には入れない）
"""
import json
from html import escape as esc
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REGIONS = {'01': '北海道・東北', '08': '関東', '15': '中部', '24': '近畿', '31': '中国・四国', '40': '九州・沖縄'}

HEAD = '''<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>都道府県の一覧（確認用）</title><style>
body{font:16px/1.5 sans-serif;color:#1f2937;margin:0 auto;max-width:1080px;padding:16px 16px 140px}
h1{font-size:24px;margin:0}h2{font-size:19px;margin:28px 0 6px}p{margin:6px 0}
table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left}
th{background:#f1f5f9;font-size:14px}tr{break-inside:avoid}
.s{width:130px;text-align:center}.n{width:120px}.c{width:140px}svg{display:block;width:112px;height:96px;margin:auto;fill:#2563eb}
.n b{font-size:19px;display:block}small{color:#64748b}label{display:block;cursor:pointer}input{width:20px;height:20px;vertical-align:-4px}
td:has(input:checked){background:#ffedd5}a{font-size:13px;color:#2563eb}.u{display:block;background:#fef3c7;padding:4px;font-size:13px}
footer{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:2px solid #94a3b8;padding:10px 16px}
footer div{max-width:1080px;margin:auto;display:flex;gap:12px}textarea{flex:1;height:64px;font:15px sans-serif}button{font-size:16px;padding:0 18px}
</style><h1>都道府県の一覧（確認用）</h1>
<p>変えたい「有名なもの」にチェックを入れると、下の欄に文章ができます。コピーして Claude に送ってください。替わりの案があれば書き足せます。</p>
<p><small>形の大きさは県ごとに拡大・縮小しています。黄色の注意書きは、確かめきれなかったものです。</small></p>'''

FOOT = '''<footer><div><textarea id="t" placeholder="変えたいものにチェックを入れてください" aria-label="送る文章"></textarea><button id="b">コピー</button></div></footer>
<script>
const t=document.getElementById('t'),b=document.getElementById('b')
document.querySelectorAll('input').forEach(i=>i.onchange=()=>{
  const v=i.value+' → \\n'
  t.value=i.checked?t.value+(t.value&&!t.value.endsWith('\\n')?'\\n':'')+v:t.value.split('\\n').filter(l=>!l.startsWith(i.value+' →')).join('\\n')})
b.onclick=async()=>{const s='次の有名なものを変えてください。\\n'+t.value
  try{await navigator.clipboard.writeText(s)}catch{t.select();document.execCommand('copy')}
  b.textContent='コピーしました';setTimeout(()=>b.textContent='コピー',1500)}
</script>'''


def load(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


def main():
    prefs, shapes = load('src/data/prefectures.json'), load('src/data/prefecture-shapes.json')
    sources = {(s['code'], s['hint']): s for s in load('scripts/prefecture_sources.json')}
    out = [HEAD]
    for p in prefs:
        code, name = p['code'], p['name']
        if code in REGIONS:
            out.append(('</table>' if code != '01' else '') + f'<h2>{REGIONS[code]}</h2><table><tr><th class="s">形<th class="n">県名'
                       '<th class="c">県庁所在地<th>有名なもの A<th>有名なもの B</tr>')
        s = shapes[code]
        cells = ''
        for mark, hint in zip('AB', p['hints']):
            src = sources.get((code, hint))  # 内容を変えて出典を直していないと、未確認と出る
            note = src.get('unsure') if src else '出典がまだありません'
            cells += (f'<td><label><input type="checkbox" value="{esc(name)}の{mark}「{esc(hint)}」"> {esc(hint)}</label>'
                      + (f'<a href="{esc(src["url"])}" target="_blank" rel="noopener">出典</a>' if src else '')
                      + (f'<span class="u">⚠ {esc(note)}</span>' if note else ''))
        out.append(f'<tr><td class="s"><svg viewBox="-4 -4 {s["w"] + 8} {s["h"] + 8}"><path fill-rule="evenodd" d="{s["d"]}"/></svg>'
                   f'<td class="n"><small>{int(code)}</small><b>{esc(name)}</b><td class="c">{esc(p["capital"])}{cells}</tr>')
    out += ['</table>', FOOT]
    (ROOT / 'prefectures-check.html').write_text(''.join(out), encoding='utf-8')
    print(f'{len(prefs)} 都道府県を prefectures-check.html に書き出しました')


main()
