import { describe, expect, it } from 'vitest';
import { COUNTRIES, SHAPES } from './countries';
import { generateQuestions, isCorrect, looksSimilar, SIMILAR_FLAGS, type Mode } from './quiz';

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

describe.each<Mode>(['flag', 'shape', 'capital'])('出題（%s）', (mode) => {
  const rounds = Array.from({ length: 500 }, (_, i) => generateQuestions(mode, seeded(i)));

  it('10問で、同じ国は1回だけ', () => {
    for (const qs of rounds) {
      expect(qs).toHaveLength(10);
      expect(new Set(qs.map((q) => q.answer.code)).size).toBe(10);
    }
  });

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

it('国旗の四択に、似た国旗が並ばない', () => {
  for (let i = 0; i < 500; i++) {
    for (const { choices } of generateQuestions('flag', seeded(i))) {
      for (const a of choices) for (const b of choices) {
        if (a !== b) expect(looksSimilar(a, b)).toBe(false);
      }
    }
  }
});
