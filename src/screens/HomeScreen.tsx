import { COUNTRIES } from '../countries';
import { CountryShape, Flag } from '../components/Country';
import { QUESTION_COUNT, type Mode } from '../quiz';

const byCode = (code: string) => COUNTRIES.find((c) => c.code === code)!;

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
      </div>
    </main>
  );
}
