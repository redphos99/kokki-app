import { COUNTRIES, type Country } from './countries';
import { hasEasyCapital, PREFECTURES, type Prefecture } from './prefectures';

/** flag: 国名 → 国旗 / shape: 国の形 → 国名 / capital: 国名 → 首都 / map: 世界地図の場所 → 国名 */
export type WorldMode = 'flag' | 'shape' | 'capital' | 'map';
/** pref-map: 日本地図の場所 → 県名 / pref-shape: 形 → 県名 / pref-capital: 県名 → 県庁所在地 / pref-famous: 有名なもの → 県名 / pref-find: 県名 → 日本地図の場所 */
export type JapanMode = 'pref-map' | 'pref-shape' | 'pref-capital' | 'pref-famous' | 'pref-find';
export type Mode = WorldMode | JapanMode;

/** 問題になるもの。国か都道府県 */
export type Place = Country | Prefecture;
export const isCountry = (p: Place): p is Country => 'formal' in p;

export interface Question {
  answer: Place;
  /** 選べるもの。四択では4つ、pref-find では47都道府県の全部 */
  choices: readonly Place[];
}

export interface Answer {
  question: Question;
  picked: Place;
}

export const QUESTION_COUNT = 10;
export const CHOICE_COUNT = 4;
/** 県庁所在地の10問のうち、県名と名前が違う県から出す数 */
export const HARD_CAPITAL_COUNT = 7;

/** 見分けにくい国旗の組。同じ問題の選択肢には並べない */
export const SIMILAR_FLAGS: readonly (readonly string[])[] = [
  ['id', 'pl'],
  ['au', 'nz'],
  ['no', 'is'],
  ['eg', 'iq'],
  ['it', 'mx'],
];

export const isCorrect = (a: Answer) => a.picked.code === a.question.answer.code;

export function looksSimilar(a: Country, b: Country): boolean {
  return SIMILAR_FLAGS.some((group) => group.includes(a.code) && group.includes(b.code));
}

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeChoices<T extends Place>(
  answer: T,
  pool: readonly T[],
  rand: () => number,
  clashes: (a: T, b: T) => boolean = () => false,
): T[] {
  const choices = [answer];
  for (const c of shuffle(pool, rand)) {
    if (choices.length === CHOICE_COUNT) break;
    if (choices.includes(c)) continue;
    if (choices.some((x) => clashes(x, c))) continue;
    choices.push(c);
  }
  return shuffle(choices, rand);
}

function worldQuestions(mode: WorldMode, rand: () => number): Question[] {
  return shuffle(COUNTRIES, rand)
    .slice(0, QUESTION_COUNT)
    .map((answer) => ({
      answer,
      choices: makeChoices(answer, COUNTRIES, rand, mode === 'flag' ? looksSimilar : undefined),
    }));
}

function capitalQuestions(rand: () => number): Question[] {
  const all = shuffle(PREFECTURES, rand);
  const hard = all.filter((p) => !hasEasyCapital(p));
  const easy = all.filter(hasEasyCapital);
  const answers = [...hard.slice(0, HARD_CAPITAL_COUNT), ...easy.slice(0, QUESTION_COUNT - HARD_CAPITAL_COUNT)];
  // 「青森市」のように見ただけで別の県だと分かるものは、間違いの選択肢に使わない
  return shuffle(answers, rand).map((answer) => ({ answer, choices: makeChoices(answer, hard, rand) }));
}

/** 同じ国や県が2回出ないように、1回分の問題を作る */
export function generateQuestions(mode: Mode, rand: () => number = Math.random): Question[] {
  switch (mode) {
    case 'pref-capital':
      return capitalQuestions(rand);
    case 'pref-map':
    case 'pref-shape':
    case 'pref-famous':
      return shuffle(PREFECTURES, rand)
        .slice(0, QUESTION_COUNT)
        .map((answer) => ({ answer, choices: makeChoices(answer, PREFECTURES, rand) }));
    case 'pref-find':
      return shuffle(PREFECTURES, rand)
        .slice(0, QUESTION_COUNT)
        .map((answer) => ({ answer, choices: PREFECTURES }));
    default:
      return worldQuestions(mode, rand);
  }
}
