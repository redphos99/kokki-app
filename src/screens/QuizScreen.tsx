import { useEffect, useState } from 'react';
import { flagUrl, type Country } from '../countries';
import { CountryName, CountryShape, Flag } from '../components/Country';
import { Hints } from '../components/Hints';
import { isCorrect, type Answer, type Mode, type Question } from '../quiz';

/** 正解してから次の問題へ進むまでの時間（正式名称を読めるように少し長め） */
const NEXT_DELAY_MS = 2000;

const ASK: Record<Mode, string> = {
  flag: 'この国の国旗はどれ？',
  shape: 'この形の国はどこ？',
  capital: 'この国の首都はどこ？',
};

interface Props {
  mode: Mode;
  questions: Question[];
  onFinish: (answers: Answer[]) => void;
  onQuit: () => void;
}

export function QuizScreen({ mode, questions, onFinish, onQuit }: Props) {
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<Country | null>(null);

  const question = questions[answers.length];
  const { answer, choices } = question;
  const correct = picked !== null && picked.code === answer.code;

  const next = () => {
    if (!picked) return;
    const all = [...answers, { question, picked }];
    if (all.length === questions.length) return onFinish(all);
    setAnswers(all);
    setPicked(null);
  };

  useEffect(() => {
    if (!correct) return;
    const timer = setTimeout(next, NEXT_DELAY_MS);
    return () => clearTimeout(timer);
    // picked が決まったときに1回だけ動かす
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [correct]);

  // 国旗が遅れて出ないように、先に読み込んでおく
  useEffect(() => {
    const codes = questions.flatMap((q) => (mode === 'flag' ? q.choices : [q.answer]));
    for (const c of codes) new Image().src = flagUrl(c.code);
  }, [questions, mode]);

  const stateOf = (c: Country) => {
    if (!picked) return '';
    if (c.code === answer.code) return ' is-answer';
    return c.code === picked.code ? ' is-missed' : ' is-dim';
  };

  return (
    <main className={`screen quiz quiz-${mode}`}>
      <header className="top-bar">
        <button className="link-btn" onClick={onQuit}>
          やめる
        </button>
        <span className="progress">
          {answers.length + 1} / {questions.length}問目
        </span>
        <span className="score">正解 {answers.filter(isCorrect).length + (correct ? 1 : 0)}</span>
      </header>

      <section className="question">
        <p className="ask">{ASK[mode]}</p>
        {mode === 'shape' ? (
          <>
            <CountryShape country={answer} label="国の形" />
            {/* 次の問題では閉じた状態に戻す */}
            <Hints key={answer.code} hints={answer.hints} />
          </>
        ) : (
          <>
            {mode === 'capital' && <Flag country={answer} alt="" />}
            <CountryName country={answer} />
          </>
        )}
      </section>

      <div className="choices">
        {choices.map((c, i) => (
          <button
            key={`${answers.length}-${c.code}`}
            className={`choice${stateOf(c)}`}
            disabled={picked !== null}
            onClick={() => setPicked(c)}
          >
            {mode === 'flag' ? (
              <>
                <Flag country={c} alt={picked ? c.name : `国旗 ${i + 1}`} />
                {picked && <span className="flag-label">{c.name}</span>}
              </>
            ) : mode === 'capital' ? (
              c.capital
            ) : (
              c.name
            )}
          </button>
        ))}
      </div>

      <section className={`feedback${picked ? (correct ? ' ok' : ' oops') : ''}`} aria-live="polite">
        {picked && (
          <>
            <strong className="verdict">{correct ? '正解！' : 'おしい！'}</strong>
            <Flag country={answer} alt="" />
            <CountryName country={answer} capital={mode === 'capital'} />
            {!correct && (
              <button className="btn btn-primary" onClick={next}>
                次へ
              </button>
            )}
          </>
        )}
      </section>
    </main>
  );
}
