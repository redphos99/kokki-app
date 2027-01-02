"""世界地図（全部の国を1枚につないだもの）を、元データから作り直すスクリプト。標準ライブラリだけで動く。

使い方:
  python -I scripts/build_world_map.py <ne_10m_admin_0_countries_jpn.geojson>

元データ: Natural Earth 1:10m「日本の立場」版（パブリックドメイン。場所は build_data.py を参照）
日本の学校の地図に合わせて、太平洋を真ん中にする。南極は省く。

出力: src/data/world-map.json
"""
import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_data import KEEP, ROOT, area, simplify  # noqa: E402

SIZE = 1000        # 地図の幅
TOLERANCE = 0.15   # 線を簡単にする強さ。小さい国は約12倍に拡大して見せるので、細かめに残す
MIN_AREA = 0.15    # これより小さい島は省く
CENTER = 150       # 真ん中の経度。左右の端が大西洋になり、出題する国が切れない


def project(lon, lat):
    """ミラー図法。lon は CENTER からの差。端の国も斜めにゆがまない（北ほど大きくなるのはメルカトル図法と同じ）"""
    return math.radians(lon), -1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(lat)))


def shifted(ring):
    """陸地の中心が -180〜180 に入るように、経度をまとめてずらす（グリーンランドなどを切らない）"""
    xs = [x for x, _ in ring]
    mid = (min(xs) + max(xs)) / 2 - CENTER
    move = (mid + 180) % 360 - 180 - mid - CENTER
    return [(x + move, y) for x, y in ring]


def opened(ring, lon):
    """180 度線に沿った辺を外し、線の上の点から始まって線の上の点で終わる形にする。線に触れない輪は None"""
    on = [abs(x - lon) < 1e-6 for x, _ in ring]
    for i in range(len(ring)):
        if on[i] and not on[(i + 1) % len(ring)]:  # 線から離れる点
            r, flags = ring[i:] + ring[:i], on[i:] + on[:i]
            end = next(k for k in range(1, len(r) + 1) if k == len(r) or flags[k])
            return r[:end + 1] if end < len(r) else None
    return None


def joined(rings):
    """180 度線で2つに切られた陸地（ロシアの東の端など）をつなぐ。輪は最後の点を重ねない形で受け取る"""
    rest = [r for r in rings if not opened(r, 180) and not opened(r, -180)]
    east = [o for o in (opened(r, 180) for r in rings) if o]
    west = [[(x + 360, y) for x, y in o] for o in (opened(r, -180) for r in rings) if o]

    def overlap(a, b):
        """線の上で、2つの陸地が重なる長さ"""
        (a0, a1), (b0, b1) = sorted((a[0][1], a[-1][1])), sorted((b[0][1], b[-1][1]))
        return min(a1, b1) - max(a0, b0)

    for a in east:
        b = max(west, key=lambda b: overlap(a, b))
        west.remove(b)
        rest.append(a + b)
    return rest


def outline(pts):
    """SVG のパス。前の点からの差で書いて、ファイルを小さくする（誤差がたまらないよう、先に丸める）"""
    q = [(round(x * 100), round(y * 100)) for x, y in pts]
    steps = ''.join(f'l{(bx - ax) / 100:g} {(by - ay) / 100:g}' for (ax, ay), (bx, by) in zip(q, q[1:]) if (ax, ay) != (bx, by))
    return f'M{q[0][0] / 100:g} {q[0][1] / 100:g}{steps}Z'


def bounds(rings):
    xs, ys = zip(*[q for r in rings for q in r])
    return min(xs), min(ys), max(xs), max(ys)


def main():
    codes = [c['code'] for c in json.loads((ROOT / 'src/data/countries.json').read_text(encoding='utf-8'))]
    lands = []
    for f in json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))['features']:
        p, g = f['properties'], f['geometry']
        if p['ADM0_A3'] == 'ATA':
            continue
        polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        # 穴（湖や、南アフリカの中のレソト）も輪として残し、fill-rule で抜く
        rings = joined([[(q[0], q[1]) for q in r[:-1]] for poly in polys for r in poly])
        lands.append((p['ISO_A2_EH'].lower(), p['ADMIN'], rings))
    flat = [(code, name, [[project(*q) for q in shifted(r)] for r in rings]) for code, name, rings in lands]
    x0, y0, x1, y1 = bounds([r for _, _, rings in flat for r in rings])
    k = SIZE / (x1 - x0)

    def path(rings):
        out = []
        for r in rings:
            r = [((x - x0) * k, (y - y0) * k) for x, y in r]
            if area(r) < MIN_AREA:
                continue
            r = simplify(r + r[:1], TOLERANCE)
            if len(r) > 3:
                out.append(outline(r[:-1]))
        return ''.join(out)

    # 島だけの領土が同じコードを持つことがあるので、一番広いものを国とする
    best = {}
    for i, (code, _, rings) in enumerate(flat):
        size = sum(area(r) for r in rings)
        if code in codes and size > best.get(code, (0, 0))[0]:
            best[code] = (size, i)
    countries = {}
    for code in codes:
        i = best[code][1]
        rings = lands[i][2]
        if code in KEEP:  # 拡大する範囲は、遠くの領土を入れずに決める
            w, s, e, n = KEEP[code]
            rings = [r for r in rings if all(w <= x <= e and s <= y <= n for x, y in r)]
        bx0, by0, bx1, by1 = bounds([[project(*q) for q in shifted(r)] for r in rings])
        countries[code] = {
            'd': path(flat[i][2]),
            'box': [round(v, 1) for v in ((bx0 - x0) * k, (by0 - y0) * k, (bx1 - bx0) * k, (by1 - by0) * k)],
        }
    used = {i for _, i in best.values()}
    others = [d for d in (path(rings) for i, (_, _, rings) in enumerate(flat) if i not in used) if d]
    data = {'w': SIZE, 'h': round((y1 - y0) * k, 1), 'countries': countries, 'others': others}
    out = ROOT / 'src/data/world-map.json'
    out.write_text(json.dumps(data, separators=(',', ':')), encoding='utf-8')
    print(f'{len(countries)} か国とそのほか {len(others)}、{data["w"]}×{data["h"]}、{out.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
