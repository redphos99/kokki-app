import type { ReactNode } from 'react';
import { COUNTRIES } from '../countries';
import { CountryShape, Flag } from '../components/Country';
import { JapanMap } from '../components/JapanMap';
import { PrefectureShape } from '../components/Prefecture';
import { WorldMap } from '../components/WorldMap';
import { PREFECTURES } from '../prefectures';
import { QUESTION_COUNT, type Mode } from '../quiz';

const country = (code: string) => COUNTRIES.find((c) => c.code === code)!;
const prefecture = (name: string) => PREFECTURES.find((p) => p.name === name)!;

/** 首都の絵（建物と星） */
function CapitalMark() {
  return (
    <svg className="shape" viewBox="0 0 120 120" aria-hidden="true">
      <path className="star" d="M60 2l5 10 11 1.5-8 7.7 2 11L60 27l-10 5.2 2-11-8-7.7L55 12z" />
      <path d="M60 36L110 60v8H10v-8zM18 74h12v28H18zM42 74h12v28H42zM66 74h12v28H66zM90 74h12v28H90zM8 106h104v10H8z" />
    </svg>
  );
}

/** 県庁所在地の絵（地図の印） */
function CityMark() {
  return (
    <svg className="shape" viewBox="0 0 120 120" aria-hidden="true">
      <path fillRule="evenodd" d="M60 6a38 38 0 0 1 38 38c0 27-38 70-38 70S22 71 22 44A38 38 0 0 1 60 6zm0 22a16 16 0 1 0 0 32 16 16 0 0 0 0-32z" />
    </svg>
  );
}

/** 有名なものの絵（りんご） */
function AppleMark() {
  return (
    <svg className="shape" viewBox="0 0 120 120" aria-hidden="true">
      <path className="leaf" d="M62 30c0-15 10-24 26-24 0 15-10 24-26 24z" />
      <path className="apple" d="M60 40c-8-7-44-10-44 26 0 26 18 48 32 48 6 0 8-3 12-3s6 3 12 3c14 0 32-22 32-48 0-36-36-33-44-26z" />
    </svg>
  );
}

/** 地図でさがす絵（虫めがね） */
function SearchMark() {
  return (
    <svg className="shape" viewBox="0 0 120 120" aria-hidden="true">
      <path className="handle" d="M74 84l10-10 28 28a7 7 0 0 1-10 10z" />
      <path fillRule="evenodd" d="M50 8a42 42 0 1 0 0 84 42 42 0 0 0 0-84zm0 12a30 30 0 1 1 0 60 30 30 0 0 1 0-60z" />
    </svg>
  );
}

export function HomeScreen({ onStart }: { onStart: (mode: Mode) => void }) {
  const card = (mode: Mode, pic: ReactNode, title: string, hint: string) => (
    <button className="mode-btn" onClick={() => onStart(mode)}>
      <span className="mode-pic">{pic}</span>
      <span className="mode-title">{title}</span>
      <span className="hint">{hint}</span>
    </button>
  );

  return (
    <main className="screen home">
      <h1>世界と日本クイズ</h1>
      <section>
        <h2>
          世界 <span className="hint">{COUNTRIES.length}か国から{QUESTION_COUNT}問</span>
        </h2>
        <div className="mode-list mode-list-4">
          {card('map', <WorldMap country={country('au')} label="" />, '場所で当てよう', '世界地図を見て、国を選ぶ')}
          {card('flag', <Flag country={country('br')} alt="" />, '国旗を当てよう', '国の名前を見て、国旗を選ぶ')}
          {card('shape', <CountryShape country={country('it')} label="" />, '国の形で当てよう', '国の形を見て、名前を選ぶ')}
          {card('capital', <CapitalMark />, '首都を当てよう', '国の名前を見て、首都を選ぶ')}
        </div>
      </section>
      <section>
        <h2>
          日本 <span className="hint">{PREFECTURES.length}都道府県から{QUESTION_COUNT}問</span>
        </h2>
        <div className="mode-list mode-list-5">
          {card('pref-map', <JapanMap prefecture={prefecture('北海道')} label="" />, '場所で当てよう', '地図を見て、県を選ぶ')}
          {card('pref-shape', <PrefectureShape prefecture={prefecture('北海道')} label="" />, '県の形で当てよう', '形を見て、県を選ぶ')}
          {card('pref-capital', <CityMark />, '県庁所在地を当てよう', '県の名前を見て選ぶ')}
          {card('pref-famous', <AppleMark />, '有名なもので当てよう', '2つ見て、県を選ぶ')}
          {card('pref-find', <SearchMark />, '地図でさがそう', '県の場所をタップする')}
        </div>
      </section>
      {/* 元データ（CC BY 4.0）の決まりで、出典と加工したことの表示が必要 */}
      <p className="credit">
        都道府県の形：「
        <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html" target="_blank" rel="noopener">
          国土数値情報（行政区域データ）
        </a>
        」（国土交通省、
        <a href="https://creativecommons.org/licenses/by/4.0/deed.ja" target="_blank" rel="noopener">
          CC BY 4.0
        </a>
        ）をもとに加工して作成
      </p>
    </main>
  );
}
