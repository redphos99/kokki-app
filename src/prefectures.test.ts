import { describe, expect, it } from 'vitest';
import japanMap from './data/japan-map.json';
import { hasEasyCapital, PREFECTURE_SHAPES, PREFECTURES, stem } from './prefectures';

describe('都道府県のデータ', () => {
  it('47あり、番号・県名・県庁所在地が重複しない', () => {
    for (const key of ['code', 'name', 'capital'] as const) {
      expect(new Set(PREFECTURES.map((p) => p[key])).size).toBe(47);
    }
    expect(PREFECTURES).toHaveLength(47);
  });

  it('全部に形がある', () => {
    expect(Object.keys(PREFECTURE_SHAPES).sort()).toEqual(PREFECTURES.map((p) => p.code));
    for (const p of PREFECTURES) expect(PREFECTURE_SHAPES[p.code].d, p.name).toMatch(/^M.+Z$/);
  });

  it('日本地図に全部の県があり、沖縄県だけが枠の中にある', () => {
    const areas: Record<string, { d: string; box: number[] }> = japanMap.prefectures;
    expect(Object.keys(areas).sort()).toEqual(PREFECTURES.map((p) => p.code));
    const [ix, iy, iw, ih] = japanMap.inset;
    for (const p of PREFECTURES) {
      const { d, box: [x, y, w, h] } = areas[p.code];
      expect(d, p.name).toMatch(/^M.+Z$/);
      const overlaps = x < ix + iw && x + w > ix && y < iy + ih && y + h > iy;
      expect(overlaps, p.name).toBe(p.name === '沖縄県');
    }
  });

  it('有名なものは2つずつあり、重複せず、どの県の県名・県庁所在地の名前も含まない', () => {
    expect(new Set(PREFECTURES.flatMap((p) => p.hints)).size).toBe(94);
    // 「津」は1文字で、ほかの言葉にも出てくるので「津市」で調べる
    const city = (c: string) => (c === '津市' ? c : c.replace(/（.*）|市$/g, ''));
    const words = PREFECTURES.flatMap((p) => [stem(p.name), city(p.capital)]);
    for (const p of PREFECTURES) {
      expect(p.hints, p.name).toHaveLength(2);
      for (const hint of p.hints) for (const word of words) expect(hint).not.toContain(word);
    }
  });

  it('県名と県庁所在地の名前が違う県は17（東京都と埼玉県は入れない）', () => {
    const hard = PREFECTURES.filter((p) => !hasEasyCapital(p)).map((p) => p.capital);
    expect(hard.join('・')).toBe(
      '札幌市・盛岡市・仙台市・水戸市・宇都宮市・前橋市・横浜市・金沢市・甲府市・名古屋市・津市・大津市・神戸市・松江市・高松市・松山市・那覇市',
    );
  });
});
