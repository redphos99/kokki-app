import type { Shape } from './countries';
import prefectures from './data/prefectures.json';
import shapes from './data/prefecture-shapes.json';

export interface Prefecture {
  /** 都道府県番号（01〜47）。形のキーを兼ねる */
  code: string;
  name: string;
  /** 県庁所在地。東京都だけは「東京（新宿区）」と書く */
  capital: string;
  /** 有名なもの2つ。県名や県庁所在地の名前は入れない */
  hints: string[];
}

export const PREFECTURES: readonly Prefecture[] = prefectures;
export const PREFECTURE_SHAPES: Readonly<Record<string, Shape>> = shapes;

/** 「青森県」→「青森」。北海道はそのまま */
export const stem = (name: string) => (name === '北海道' ? name : name.replace(/[都府県]$/, ''));

/** 県名から県庁所在地が分かってしまう県か。埼玉県（さいたま市）は読みが同じ、東京都は名前が入っている */
export const hasEasyCapital = (p: Prefecture) => p.name === '埼玉県' || p.capital.startsWith(stem(p.name));
