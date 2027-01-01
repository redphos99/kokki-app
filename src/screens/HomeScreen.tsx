import { COUNTRIES } from '../countries';
import { CountryShape, Flag } from '../components/Country';
import { QUESTION_COUNT, type Mode } from '../quiz';

const byCode = (code: string) => COUNTRIES.find((c) => c.code === code)!;

/** 首都の絵（建物と星） */
function CapitalMark() {
  return (
    <svg className="shape" viewBox="0 0 120 120" aria-hidden="true">
      <path className="star" d="M60 2l5 10 11 1.5-8 7.7 2 11L60 27l-10 5.2 2-11-8-7.7L55 12z" />
      <path d="M60 36L110 60v8H10v-8zM18 74h12v28H18zM42 74h12v28H42zM66 74h12v28H66zM90 74h12v28H90zM8 106h104v10H8z" />
    </svg>
  );
}

export function HomeScreen({ onStart }: { onStart: (mode: Mode) => void }) {
  return (
    <main className="screen home">
      <h1>国旗と国の形クイズ</h1>
      <p className="hint">世界の{COUNTRIES.length}か国から{QUESTION_COUNT}問出るよ</p>
      <div className="mode-list">
        <button className="mode-btn" onClick={() => onStart('flag')}>
          <span className="mode-pic">
            <Flag country={byCode('br')} alt="" />
          </span>
          <span className="mode-title">国旗を当てよう</span>
          <span className="hint">国の名前を見て、国旗を選ぶ</span>
        </button>
        <button className="mode-btn" onClick={() => onStart('shape')}>
          <span className="mode-pic">
            <CountryShape country={byCode('it')} label="" />
          </span>
          <span className="mode-title">国の形で当てよう</span>
          <span className="hint">国の形を見て、名前を選ぶ</span>
        </button>
        <button className="mode-btn" onClick={() => onStart('capital')}>
          <span className="mode-pic">
            <CapitalMark />
          </span>
          <span className="mode-title">首都を当てよう</span>
          <span className="hint">国の名前を見て、首都を選ぶ</span>
        </button>
      </div>
    </main>
  );
}
