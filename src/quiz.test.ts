import { describe, expect, it } from 'vitest';
import { COUNTRIES, SHAPES } from './countries';
import worldMap from './data/world-map.json';
import { hasEasyCapital, PREFECTURES, type Prefecture } from './prefectures';
import { generateQuestions, isCorrect, isCountry, looksSimilar, SIMILAR_FLAGS, type Mode } from './quiz';

/** 毎回同じ結果になる乱数 */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const flagFiles = Object.keys(import.meta.glob('../public/flags/*.svg'));

describe('国のデータ', () => {
  it('50か国あり、コード・通称・首都が重複しない', () => {
    expect(COUNTRIES).toHaveLength(50);
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(50);
    expect(new Set(COUNTRIES.map((c) => c.name)).size).toBe(50);
    expect(new Set(COUNTRIES.map((c) => c.capital)).size).toBe(50);
  });

  it('全部の国に正式名称・首都・国旗・形がある', () => {
    for (const c of COUNTRIES) {
      expect(c.formal, c.name).not.toBe('');
      expect(c.capital, c.name).toBeTruthy();
      expect(flagFiles, c.name).toContain(`../public/flags/${c.code}.svg`);
      expect(SHAPES[c.code]?.d, c.name).toMatch(/^M.+Z$/);
    }
  });

  it('世界地図に全部の国があり、地図からはみ出さない', () => {
    const areas: Record<string, { d: string; box: number[] }> = worldMap.countries;
    expect(Object.keys(areas).sort()).toEqual(COUNTRIES.map((c) => c.code).sort());
    for (const c of COUNTRIES) {
      const { d, box: [x, y, w, h] } = areas[c.code];
      expect(d, c.name).toMatch(/^M.+Z$/);
      expect(Math.min(x, y), c.name).toBeGreaterThanOrEqual(0);
      expect(x + w, c.name).toBeLessThanOrEqual(worldMap.w);
      expect(y + h, c.name).toBeLessThanOrEqual(worldMap.h);
    }
  });

  it('ヒントは2つずつあり、ほかの国と重複せず、答えの名前を含まない', () => {
    const all = COUNTRIES.flatMap((c) => c.hints);
    expect(new Set(all).size).toBe(100);
    for (const c of COUNTRIES) {
      expect(c.hints, c.name).toHaveLength(2);
      for (const hint of c.hints) {
        expect(hint).not.toBe('');
        for (const word of [c.name, c.formal, c.capital]) expect(hint).not.toContain(word);
      }
    }
  });

  it('似た国旗の組に、リストにない国が混ざっていない', () => {
    const codes = COUNTRIES.map((c) => c.code);
    for (const code of SIMILAR_FLAGS.flat()) expect(codes).toContain(code);
  });
});

const WORLD: Mode[] = ['flag', 'shape', 'capital', 'map'];
const JAPAN: Mode[] = ['pref-map', 'pref-shape', 'pref-capital', 'pref-famous', 'pref-find'];

const ALL: Mode[] = [...WORLD, ...JAPAN];
/** 地図でさがすモードだけは四択ではない */
const FOUR_CHOICES = ALL.filter((mode) => mode !== 'pref-find');

describe.each(ALL)('出題（%s）', (mode) => {
  const rounds = Array.from({ length: 500 }, (_, i) => generateQuestions(mode, seeded(i)));

  it('世界のモードには国だけ、日本のモードには都道府県だけが出る', () => {
    for (const q of rounds.flat()) {
      for (const c of q.choices) expect(isCountry(c)).toBe(WORLD.includes(mode));
    }
  });

  it('どの国・県も出題される', () => {
    const seen = new Set(rounds.flat().map((q) => q.answer.code));
    expect(seen.size).toBe(WORLD.includes(mode) ? COUNTRIES.length : PREFECTURES.length);
  });

  it('10問で、同じ国や県は1回だけ', () => {
    for (const qs of rounds) {
      expect(qs).toHaveLength(10);
      expect(new Set(qs.map((q) => q.answer.code)).size).toBe(10);
    }
  });

});

describe.each(FOUR_CHOICES)('四択（%s）', (mode) => {
  const rounds = Array.from({ length: 500 }, (_, i) => generateQuestions(mode, seeded(i)));

  it('選択肢は重複のない4つで、正解が必ず1つ入る', () => {
    for (const q of rounds.flat()) {
      expect(new Set(q.choices.map((c) => c.code)).size).toBe(4);
      expect(q.choices.filter((picked) => isCorrect({ question: q, picked }))).toHaveLength(1);
    }
  });

  it('正解の位置がかたよらない', () => {
    const counts = [0, 0, 0, 0];
    for (const q of rounds.flat()) counts[q.choices.indexOf(q.answer)]++;
    for (const n of counts) expect(n / 5000).toBeCloseTo(0.25, 1);
  });
});

it('地図でさがすモードでは、47都道府県のどれでも選べて、正解は1つだけ', () => {
  for (const q of generateQuestions('pref-find', seeded(1))) {
    expect(q.choices).toHaveLength(47);
    expect(q.choices.filter((picked) => isCorrect({ question: q, picked }))).toEqual([q.answer]);
  }
});

it('国旗の四択に、似た国旗が並ばない', () => {
  for (let i = 0; i < 500; i++) {
    for (const { choices } of generateQuestions('flag', seeded(i))) {
      const countries = choices.filter(isCountry);
      for (const a of countries) for (const b of countries) {
        if (a !== b) expect(looksSimilar(a, b)).toBe(false);
      }
    }
  }
});

describe('県庁所在地の出題', () => {
  const rounds = Array.from({ length: 500 }, (_, i) => generateQuestions('pref-capital', seeded(i)));
  const isEasy = (p: unknown) => hasEasyCapital(p as Prefecture);

  it('10問中7問は、県名と県庁所在地の名前が違う県', () => {
    for (const qs of rounds) expect(qs.filter((q) => !isEasy(q.answer))).toHaveLength(7);
  });

  it('やさしい問題が、いつも同じ順番に出ない', () => {
    const counts = Array.from({ length: 10 }, (_, i) => rounds.filter((qs) => isEasy(qs[i].answer)).length);
    for (const n of counts) expect(n / 500).toBeCloseTo(0.3, 0.9);
  });

  it('間違いの選択肢に、名前で別の県だと分かるものが入らない', () => {
    for (const q of rounds.flat()) {
      for (const c of q.choices) if (c !== q.answer) expect(isEasy(c)).toBe(false);
    }
  });
});
