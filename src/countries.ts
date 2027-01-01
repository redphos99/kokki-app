import countries from './data/countries.json';
import shapes from './data/shapes.json';

export interface Country {
  /** ISO の2文字コード。国旗のファイル名と形のキーを兼ねる */
  code: string;
  /** 通称 */
  name: string;
  /** 正式名称（通称と同じ国もある） */
  formal: string;
  /** 首都（外務省の表記に合わせる） */
  capital: string;
}

export interface Shape {
  w: number;
  h: number;
  /** SVG のパス */
  d: string;
}

export const COUNTRIES: readonly Country[] = countries;
export const SHAPES: Readonly<Record<string, Shape>> = shapes;

export const flagUrl = (code: string) => `./flags/${code}.svg`;
