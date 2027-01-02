"""日本地図（47都道府県を1枚につないだもの）を、元データから作り直すスクリプト。標準ライブラリだけで動く。

使い方:
  python -I scripts/build_japan_map.py <N03-20260101_prefecture.geojson> <ne_10m_lakes.geojson>

元データと、省く島は build_prefectures.py と同じ。沖縄県は左上の枠の中に、大きくして入れる。

出力: src/data/japan-map.json
"""
import json
import sys
from collections import defaultdict
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_data import ROOT, area, project, simplify  # noqa: E402
from build_prefectures import KEEP, features, polygons, thin  # noqa: E402

SIZE = 1000        # 長い辺の長さ
TOLERANCE = 0.5    # 線を簡単にする強さ。となりの県とのずれは境目の線で隠れる
MIN_AREA = 1.5     # これより小さい島は省く
CENTER = (138, 38)
INSET = (30, 60, 220, 220)  # 沖縄県を入れる枠（x, y, 幅, 高さ）
INSET_MARGIN = 24


def bounds(rings):
    xs, ys = zip(*[q for r in rings for q in r])
    return min(xs), min(ys), max(xs), max(ys)


def main():
    found = defaultdict(list)
    for f in features(sys.argv[1]):
        code = (f['properties']['N03_007'] or '')[:2]
        w, s, e, n = KEEP.get(code, (122, 24, 149.5, 46))
        for p in polygons(f['geometry']):
            xs, ys = zip(*((q[0], q[1]) for q in p[0]))
            # この地図では見えない、約1km より小さい島は先に省く
            if w <= min(xs) and max(xs) <= e and s <= min(ys) and max(ys) <= n and max(xs) - min(xs) > 0.01:
                found[code].append(thin([(q[0], q[1]) for q in p[0]], 0.001))
    for f in json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))['features']:
        if f['properties']['name'] == 'Biwa Ko':
            found['25'].append([(q[0], q[1]) for q in polygons(f['geometry'])[0][0]])
    flat = {c: [[project(x, y, *CENTER) for x, y in r] for r in rings] for c, rings in sorted(found.items())}

    x0, y0, x1, y1 = bounds([r for c, rings in flat.items() if c != '47' for r in rings])
    scale = SIZE / max(x1 - x0, y1 - y0)
    ox0, oy0, ox1, oy1 = bounds(flat['47'])
    ix, iy, iw, ih = INSET
    oscale = min((iw - 2 * INSET_MARGIN) / (ox1 - ox0), (ih - 2 * INSET_MARGIN) / (oy1 - oy0))

    def place(code, x, y):
        if code == '47':
            return (ix + iw / 2 + (x - (ox0 + ox1) / 2) * oscale, iy + ih / 2 + (y - (oy0 + oy1) / 2) * oscale)
        return (x - x0) * scale, (y - y0) * scale

    out = {}
    for code, rings in flat.items():
        rings = [[place(code, x, y) for x, y in r] for r in rings]
        rings = [s for s in (simplify(r, TOLERANCE) for r in rings if area(r) >= MIN_AREA) if len(s) > 3]
        bx0, by0, bx1, by1 = bounds(rings)
        out[code] = {
            'd': ''.join('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in r[:-1]) + 'Z' for r in rings),
            'box': [round(v, 1) for v in (bx0, by0, bx1 - bx0, by1 - by0)],
        }
    data = {'w': round((x1 - x0) * scale, 1), 'h': round((y1 - y0) * scale, 1), 'inset': INSET, 'prefectures': out}
    path = ROOT / 'src/data/japan-map.json'
    path.write_text(json.dumps(data, separators=(',', ':')), encoding='utf-8')
    print(f'{len(out)} 都道府県、{data["w"]}×{data["h"]}、{path.name} {path.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
