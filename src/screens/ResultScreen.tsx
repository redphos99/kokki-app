import type { Country } from '../countries';
import { CountryName, CountryShape, Flag } from '../components/Country';
import { isCorrect, type Answer, type Mode } from '../quiz';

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

function CountryList({ title, kind, countries, mode }: {
  title: string;
  kind: 'missed' | 'correct';
  countries: Country[];
  mode: Mode;
}) {
  if (countries.length === 0) return null;
  return (
    <section>
      <h2>
        {title}（{countries.length}）
      </h2>
      <ul className={`review review-${kind}`}>
        {countries.map((c) => (
          <li key={c.code}>
            <Flag country={c} alt={`${c.name}の国旗`} />
            <CountryShape country={c} label={`${c.name}の形`} />
            <CountryName country={c} capital={mode === 'capital'} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ResultScreen({ mode, answers, onRetry, onHome }: Props) {
  const missed = answers.filter((a) => !isCorrect(a)).map((a) => a.question.answer);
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
      <CountryList title="覚えておきたい国" kind="missed" countries={missed} mode={mode} />
      <CountryList title="正解した国" kind="correct" countries={correct} mode={mode} />
    </main>
  );
}
