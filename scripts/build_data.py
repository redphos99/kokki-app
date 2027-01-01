"""国の形（SVG のパス）と国旗を、元データから作り直すスクリプト。標準ライブラリだけで動く。

使い方:
  python -I scripts/build_data.py <ne_10m_admin_0_countries_jpn.geojson> <flag-icons の package フォルダ>

元データ:
  形   Natural Earth 1:10m「日本の立場」版（パブリックドメイン）
       https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
  国旗 flag-icons（MIT） https://www.npmjs.com/package/flag-icons

出力: src/data/shapes.json、public/flags/*.svg、shapes-check.html（目視確認用の一覧）
"""
import html
import json
import math
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SIZE = 400        # 長い辺の長さ
TOLERANCE = 0.45  # 線を簡単にする強さ
MIN_AREA = 1.2    # これより小さい島は省く

# 本土から離れた領土を省くための範囲（西, 南, 東, 北）
KEEP = {
    'jp': (122, 24, 149.5, 46),    # 小笠原などの小さな島は省く。沖縄・北方領土は入れる
    'us': (-126, 24, -66, 50),     # アラスカとハワイは省く
    'fr': (-6, 41, 10, 52),
    'es': (-10, 35.8, 5, 44),
    'pt': (-10, 36, -6, 43),
    'no': (4, 57, 32, 72),
    'cl': (-77, -57, -66, -17),
    'au': (112, -44, 155, -10),
    'nz': (166, -48, 179.5, -34),
    'za': (16, -36, 34, -21),
    'br': (-75, -35, -34, 6),
    'dk': (7.5, 54, 15.5, 58),
}


def project(lon, lat, lon0, lat0):
    """ランベルト正積方位図法（面積の比を保つ）"""
    d = math.radians((lon - lon0 + 180) % 360 - 180)
    p, p0 = math.radians(lat), math.radians(lat0)
    k = math.sqrt(2 / (1 + math.sin(p0) * math.sin(p) + math.cos(p0) * math.cos(p) * math.cos(d)))
    return (k * math.cos(p) * math.sin(d),
            -k * (math.cos(p0) * math.sin(p) - math.sin(p0) * math.cos(p) * math.cos(d)))


def area(r):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2


def simplify(pts, tol):
    """Douglas-Peucker 法"""
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        (ax, ay), (bx, by) = pts[i], pts[j]
        dx, dy = bx - ax, by - ay
        n = math.hypot(dx, dy)
        best, at = 0, -1
        for k in range(i + 1, j):
            px, py = pts[k]
            dist = abs(dx * (py - ay) - dy * (px - ax)) / n if n else math.hypot(px - ax, py - ay)
            if dist > best:
                best, at = dist, k
        if best > tol:
            keep[at] = True
            stack += [(i, at), (at, j)]
    return [p for p, k in zip(pts, keep) if k]


def center(pts):
    """180 度線をまたぐ国（ロシア）でも正しい中心を返す"""
    base = pts[0][0]
    xs = [(x - base + 180) % 360 - 180 for x, _ in pts]
    ys = [y for _, y in pts]
    return base + (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2


def shape(geom, box):
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    if box:
        w, s, e, n = box
        polys = [p for p in polys if all(w <= x <= e and s <= y <= n for x, y, *_ in p[0])]
    polys = [[[(q[0], q[1]) for q in r] for r in p] for p in polys]
    # 一番大きい陸地から始めて、全体の中心を決める
    polys.sort(key=lambda p: -area(p[0]))
    c = center([q for p in polys for q in p[0]])
    flat = [[[project(x, y, *c) for x, y in r] for r in p] for p in polys]
    pts = [q for p in flat for q in p[0]]
    x0, x1 = min(x for x, _ in pts), max(x for x, _ in pts)
    y0, y1 = min(y for _, y in pts), max(y for _, y in pts)
    k = SIZE / max(x1 - x0, y1 - y0)
    out = []
    for i, p in enumerate(flat):
        for r in p:
            r = [((x - x0) * k, (y - y0) * k) for x, y in r]
            if area(r) < MIN_AREA:
                continue
            r = simplify(r, TOLERANCE)
            if len(r) > 3:
                out.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in r[:-1]) + 'Z')
    return {'w': round((x1 - x0) * k, 1), 'h': round((y1 - y0) * k, 1), 'd': ''.join(out)}


def main():
    geojson, flags = Path(sys.argv[1]), Path(sys.argv[2])
    countries = json.loads((ROOT / 'src/data/countries.json').read_text(encoding='utf-8'))
    # 島だけの領土が同じコードを持つことがあるので、国コードと国の種類で選ぶ
    found = {}
    for f in json.loads(geojson.read_text(encoding='utf-8'))['features']:
        code = f['properties']['ISO_A2_EH'].lower()
        size = sum(area([(q[0], q[1]) for q in p[0]]) for p in (
            f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiPolygon'
            else [f['geometry']['coordinates']]))
        if code not in found or size > found[code][0]:
            found[code] = (size, f['geometry'])
    shapes, cells = {}, []
    (ROOT / 'public/flags').mkdir(parents=True, exist_ok=True)
    for c in countries:
        code = c['code']
        s = shapes[code] = shape(found[code][1], KEEP.get(code))
        shutil.copyfile(flags / f'flags/4x3/{code}.svg', ROOT / f'public/flags/{code}.svg')
        cells.append(
            f'<figure><svg viewBox="-4 -4 {s["w"] + 8} {s["h"] + 8}"><path fill-rule="evenodd" d="{s["d"]}"/></svg>'
            f'<img src="public/flags/{code}.svg"><figcaption>{html.escape(c["name"])}'
            f'<small>{html.escape(c["formal"])}</small></figcaption></figure>')
    shutil.copyfile(flags / 'LICENSE', ROOT / 'public/flags/LICENSE.txt')
    (ROOT / 'src/data/shapes.json').write_text(json.dumps(shapes, separators=(',', ':')), encoding='utf-8')
    (ROOT / 'shapes-check.html').write_text(
        '<!doctype html><html lang="ja"><meta charset="utf-8"><title>国の一覧（確認用）</title><style>'
        'body{font-family:sans-serif;display:grid;grid-template-columns:repeat(9,1fr);gap:6px;margin:8px}'
        'figure{margin:0;text-align:center;border:1px solid #ddd;padding:4px;font-size:13px}svg{width:100%;height:96px;fill:#2563eb}'
        'img{height:30px;border:1px solid #ccc}small{display:block;font-size:9px}</style>' + ''.join(cells),
        encoding='utf-8')
    total = (ROOT / 'src/data/shapes.json').stat().st_size
    print(f'{len(shapes)} か国、shapes.json {total // 1024} KB')


if __name__ == '__main__':
    main()
