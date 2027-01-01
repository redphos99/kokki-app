import { COUNTRIES, type Country } from './countries';

/** flag: 国名 → 国旗 / shape: 国の形 → 国名 / capital: 国名 → 首都 */
export type Mode = 'flag' | 'shape' | 'capital';

export interface Question {
  answer: Country;
  choices: Country[];
}

export interface Answer {
  question: Question;
  picked: Country;
}

export const QUESTION_COUNT = 10;
export const CHOICE_COUNT = 4;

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

function makeChoices(answer: Country, mode: Mode, rand: () => number): Country[] {
  const choices = [answer];
  for (const c of shuffle(COUNTRIES, rand)) {
    if (choices.length === CHOICE_COUNT) break;
    if (choices.includes(c)) continue;
    if (mode === 'flag' && choices.some((x) => looksSimilar(x, c))) continue;
    choices.push(c);
  }
  return shuffle(choices, rand);
}

/** 同じ国が2回出ないように、1回分の問題を作る */
export function generateQuestions(mode: Mode, rand: () => number = Math.random): Question[] {
  return shuffle(COUNTRIES, rand)
    .slice(0, QUESTION_COUNT)
    .map((answer) => ({ answer, choices: makeChoices(answer, mode, rand) }));
}
