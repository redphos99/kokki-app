"""都道府県の形（SVG のパス）を、元データから作り直すスクリプト。標準ライブラリだけで動く。

使い方:
  python -I scripts/build_prefectures.py <N03-20260101_prefecture.geojson> <ne_10m_lakes.geojson>

元データ:
  形     国土数値情報 行政区域データ（N03、2026年1月1日時点、CC BY 4.0、出典の表示が必要）
         https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html
         zip の中の N03-20260101_prefecture.geojson を使う
  琵琶湖 Natural Earth 1:10m（パブリックドメイン）。N03 では湖も県の一部として塗られているため
         https://github.com/nvkelso/natural-earth-vector/tree/master/geojson

出力: src/data/prefecture-shapes.json
"""
import json
import sys
from collections import defaultdict
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_data import ROOT, SIZE, TOLERANCE, area, center, project, simplify  # noqa: E402

MIN_AREA = 4  # これより小さい島は省く（国の形より強め。点にしか見えない島が多いため）

# 遠い島を省くための範囲（西, 南, 東, 北）。この中にすっぽり入る陸地だけを描く
KEEP = {
    '13': (138.9, 35.4, 140, 36),       # 伊豆諸島・小笠原諸島を省く
    '17': (136, 36, 137.5, 37.56),      # 舳倉島・七ツ島を省く
    '32': (131.6, 34.2, 133.5, 36.4),   # 竹島を省く（隠岐は入れる）
    '40': (130, 33, 131.3, 34.05),      # 沖ノ島などを省く
    '42': (128.5, 32.5, 130.5, 34.8),   # 男女群島を省く（対馬・壱岐・五島は入れる）
    '46': (129.6, 30.1, 131.3, 32.4),   # トカラ列島・奄美群島などを省く（屋久島・種子島は入れる）
    '47': (127.6, 26, 128.4, 26.9),    # 沖縄本島とまわりの島だけ
}


def thin(r, step):
    """細かすぎる点を先に間引く（元データは約5m間隔なので、そのままだと遅い）"""
    out = [r[0]]
    for q in r[1:-1]:
        if abs(q[0] - out[-1][0]) + abs(q[1] - out[-1][1]) > step:
            out.append(q)
    return out + [r[-1]]


def shape(polys):
    c = center([q for p in polys for q in p[0]])
    flat = [[[project(x, y, *c) for x, y in r] for r in p] for p in polys]
    # 見えない小さな島は、枠の大きさにも影響させない
    span = max(max(v) - min(v) for v in zip(*[q for p in flat for q in p[0]]))
    flat = [p for p in flat if area(p[0]) * (SIZE / span) ** 2 >= MIN_AREA]
    xs, ys = zip(*[q for p in flat for q in p[0]])
    x0, y0, w, h = min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
    k = SIZE / max(w, h)
    out = []
    for r in (r for p in flat for r in p):
        r = [((x - x0) * k, (y - y0) * k) for x, y in r]
        if area(r) < MIN_AREA:
            continue
        r = simplify(r, TOLERANCE)
        if len(r) > 3:
            out.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in r[:-1]) + 'Z')
    return {'w': round(w * k, 1), 'h': round(h * k, 1), 'd': ''.join(out)}


def polygons(geom):
    return geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]


def features(path):
    """元データは500MBを超えるので、1行（1つの陸地）ずつ読む"""
    with open(path, encoding='utf-8') as lines:
        for line in lines:
            if line.lstrip().startswith('{ "type": "Feature",'):
                yield json.loads(line.strip().rstrip(','))


def main():
    found = defaultdict(list)
    for f in features(sys.argv[1]):
        code = (f['properties']['N03_007'] or '')[:2]
        w, s, e, n = KEEP.get(code, (122, 24, 149.5, 46))
        for p in polygons(f['geometry']):
            # 一辺が約100m に満たない岩などは、ここで省く
            xs, ys = zip(*((q[0], q[1]) for q in p[0]))
            if w <= min(xs) and max(xs) <= e and s <= min(ys) and max(ys) <= n and max(xs) - min(xs) > 0.001:
                found[code].append([thin([(q[0], q[1]) for q in r], 0.0002) for r in p])
    for f in json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))['features']:
        if f['properties']['name'] == 'Biwa Ko':
            found['25'][0].append([(q[0], q[1]) for q in polygons(f['geometry'])[0][0]])
    prefs = json.loads((ROOT / 'src/data/prefectures.json').read_text(encoding='utf-8'))
    codes = [p['code'] for p in prefs]
    shapes = {c: shape(found[c]) for c in codes}
    out = ROOT / 'src/data/prefecture-shapes.json'
    out.write_text(json.dumps(shapes, separators=(',', ':')), encoding='utf-8')
    print(f'{len(shapes)} 都道府県、{out.name} {out.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
