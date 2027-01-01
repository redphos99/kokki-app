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

export function ResultScreen({ mode, answers, onRetry, onHome }: Props) {
  const missed = answers.filter((a) => !isCorrect(a)).map((a) => a.question.answer);
  const correct = answers.length - missed.length;

  return (
    <main className="screen result">
      <h1>{message(correct, answers.length)}</h1>
      <p className="result-score">
        {answers.length}問中 <strong>{correct}</strong>問正解
      </p>
      <div className="actions">
        <button className="btn btn-primary" onClick={onRetry}>
          もう一度
        </button>
        <button className="btn btn-secondary" onClick={onHome}>
          最初の画面へ
        </button>
      </div>
      {missed.length > 0 && (
        <section>
          <h2>覚えておきたい国</h2>
          <ul className="missed">
            {missed.map((c) => (
              <li key={c.code}>
                <Flag country={c} alt={`${c.name}の国旗`} />
                <CountryShape country={c} label={`${c.name}の形`} />
                <CountryName country={c} capital={mode === 'capital'} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
