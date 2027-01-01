import { describe, expect, it } from 'vitest';
import prefectures from './data/prefectures.json';
import shapes from './data/prefecture-shapes.json';

/** 「青森県」→「青森」。北海道はそのまま */
const stem = (name: string) => (name === '北海道' ? name : name.replace(/[都府県市]$/, ''));

describe('都道府県のデータ', () => {
  it('47あり、番号・県名・県庁所在地が重複しない', () => {
    for (const key of ['code', 'name', 'capital'] as const) {
      expect(new Set(prefectures.map((p) => p[key])).size).toBe(47);
    }
    expect(prefectures).toHaveLength(47);
  });

  it('全部に形がある', () => {
    expect(Object.keys(shapes).sort()).toEqual(prefectures.map((p) => p.code));
    for (const p of prefectures) expect(shapes[p.code as keyof typeof shapes].d, p.name).toMatch(/^M.+Z$/);
  });

  it('有名なものは2つずつあり、重複せず、どの県の県名・県庁所在地の名前も含まない', () => {
    expect(new Set(prefectures.flatMap((p) => p.hints)).size).toBe(94);
    // 「津」は1文字で、ほかの言葉にも出てくるので「津市」で調べる
    const words = prefectures.flatMap((p) => [stem(p.name), p.capital === '津市' ? '津市' : stem(p.capital)]);
    for (const p of prefectures) {
      expect(p.hints, p.name).toHaveLength(2);
      for (const hint of p.hints) for (const word of words) expect(hint).not.toContain(word);
    }
  });
});
