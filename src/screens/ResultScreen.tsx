import { CountryName, CountryShape, Flag } from '../components/Country';
import { PrefectureName, PrefectureShape } from '../components/Prefecture';
import { isCorrect, isCountry, type Answer, type Mode, type Place } from '../quiz';

interface Props {
  mode: Mode;
  answers: Answer[];
  onRetry: () => void;
  onHome: () => void;
}

function message(correct: number, total: number): string {
  if (correct === total) return '全問正解！すごい！';
  if (correct >= total * 0.7) return 'よくできました！';
  return '最後までがんばったね！';
}

function PlaceList({ title, kind, places, mode }: {
  title: string;
  kind: 'missed' | 'correct';
  places: Place[];
  mode: Mode;
}) {
  if (places.length === 0) return null;
  return (
    <section>
      <h2>
        {title}（{places.length}）
      </h2>
      <ul className={`review review-${kind}`}>
        {places.map((c) => (
          <li key={c.code}>
            {isCountry(c) ? (
              <>
                <Flag country={c} alt={`${c.name}の国旗`} />
                <CountryShape country={c} label={`${c.name}の形`} />
                <CountryName country={c} capital={mode === 'capital'} />
              </>
            ) : (
              <>
                <PrefectureShape prefecture={c} label={`${c.name}の形`} />
                <PrefectureName prefecture={c} capital={mode === 'pref-capital'} famous={mode === 'pref-famous'} />
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ResultScreen({ mode, answers, onRetry, onHome }: Props) {
  const missed = answers.filter((a) => !isCorrect(a)).map((a) => a.question.answer);
  const noun = answers.every((a) => isCountry(a.question.answer)) ? '国' : '都道府県';
  const correct = answers.filter(isCorrect).map((a) => a.question.answer);

  return (
    <main className="screen result">
      <h1>{message(correct.length, answers.length)}</h1>
      <p className="result-score">
        {answers.length}問中 <strong>{correct.length}</strong>問正解
      </p>
      <div className="actions">
        <button className="btn btn-primary" onClick={onRetry}>
          もう一度
        </button>
        <button className="btn btn-secondary" onClick={onHome}>
          最初の画面へ
        </button>
      </div>
      <PlaceList title={`覚えておきたい${noun}`} kind="missed" places={missed} mode={mode} />
      <PlaceList title={`正解した${noun}`} kind="correct" places={correct} mode={mode} />
    </main>
  );
}
