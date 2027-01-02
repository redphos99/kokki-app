import { useEffect, useState } from 'react';
import { flagUrl } from '../countries';
import { CountryName, CountryShape, Flag } from '../components/Country';
import { Hints } from '../components/Hints';
import { FindMap, JapanMap } from '../components/JapanMap';
import { PrefectureName, PrefectureShape } from '../components/Prefecture';
import { WorldMap } from '../components/WorldMap';
import { PREFECTURES, type Prefecture } from '../prefectures';
import { isCorrect, isCountry, type Answer, type Mode, type Place, type Question } from '../quiz';

/** 正解してから次の問題へ進むまでの時間（正式名称を読めるように少し長め） */
const NEXT_DELAY_MS = 2000;

const ASK: Record<Mode, string> = {
  flag: 'この国の国旗はどれ？',
  shape: 'この形の国はどこ？',
  capital: 'この国の首都はどこ？',
  map: '色をぬった国はどこ？',
  'pref-map': '色をぬった所はどこ？',
  'pref-shape': 'この形の都道府県はどこ？',
  'pref-capital': '県庁所在地はどこ？',
  'pref-famous': 'この2つが有名なのはどこ？',
  'pref-find': 'どこにあるかな？ 地図をタップしてね',
};

function Prompt({ mode, answer }: { mode: Mode; answer: Place }) {
  if (!isCountry(answer)) {
    if (mode === 'pref-map') return <JapanMap prefecture={answer} label="1つの県に色をぬった日本地図" />;
    if (mode === 'pref-shape') return <PrefectureShape prefecture={answer} label="都道府県の形" />;
    if (mode === 'pref-famous') {
      return (
        <ul className="famous">
          {answer.hints.map((hint) => (
            <li key={hint}>{hint}</li>
          ))}
        </ul>
      );
    }
    return (
      <>
        {/* 形を出すと地図で見つけやすくなりすぎるので、pref-find では名前だけ */}
        {mode === 'pref-capital' && <PrefectureShape prefecture={answer} label="" />}
        <PrefectureName prefecture={answer} />
      </>
    );
  }
  if (mode === 'map') return <WorldMap country={answer} label="1つの国に色をぬった世界地図" zoom />;
  if (mode === 'shape') {
    return (
      <>
        <CountryShape country={answer} label="国の形" />
        {/* 次の問題では閉じた状態に戻す */}
        <Hints key={answer.code} hints={answer.hints} />
      </>
    );
  }
  return (
    <>
      {mode === 'capital' && <Flag country={answer} alt="" />}
      <CountryName country={answer} />
    </>
  );
}

interface Props {
  mode: Mode;
  questions: Question[];
  onFinish: (answers: Answer[]) => void;
  onQuit: () => void;
}

export function QuizScreen({ mode, questions, onFinish, onQuit }: Props) {
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<Place | null>(null);

  /** pref-find で、決める前に地図で選んでいる県 */
  const [selected, setSelected] = useState<Prefecture | null>(null);

  const question = questions[answers.length];
  const { answer, choices } = question;
  const correct = picked !== null && picked.code === answer.code;

  const next = () => {
    if (!picked) return;
    const all = [...answers, { question, picked }];
    if (all.length === questions.length) return onFinish(all);
    setAnswers(all);
    setPicked(null);
    setSelected(null);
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
    for (const c of codes) if (isCountry(c)) new Image().src = flagUrl(c.code);
  }, [questions, mode]);

  const stateOf = (c: Place) => {
    if (!picked) return '';
    if (c.code === answer.code) return ' is-answer';
    return c.code === picked.code ? ' is-missed' : ' is-dim';
  };

  const isShape = mode === 'shape' || mode === 'pref-shape' || mode === 'pref-map';
  const isCapital = mode === 'capital' || mode === 'pref-capital';

  return (
    <main className={`screen quiz quiz-${mode}${isShape ? ' quiz-side' : ''}`}>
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
        <Prompt mode={mode} answer={answer} />
      </section>

      {mode === 'pref-find' && !isCountry(answer) ? (
        <>
          {/* 次の問題では、拡大した円を消す */}
          <FindMap
            key={answer.code}
            selected={selected}
            answer={picked && answer}
            onSelect={(code) => setSelected(PREFECTURES.find((p) => p.code === code) ?? null)}
          />
          <button
            className="btn btn-primary decide"
            disabled={!selected || picked !== null}
            onClick={() => setPicked(selected)}
          >
            ここにする
          </button>
        </>
      ) : (
        <div className="choices">
          {choices.map((c, i) => (
            <button
              key={`${answers.length}-${c.code}`}
              className={`choice${stateOf(c)}`}
              disabled={picked !== null}
              onClick={() => setPicked(c)}
            >
              {mode === 'flag' && isCountry(c) ? (
                <>
                  <Flag country={c} alt={picked ? c.name : `国旗 ${i + 1}`} />
                  {picked && <span className="flag-label">{c.name}</span>}
                </>
              ) : isCapital ? (
                c.capital
              ) : (
                c.name
              )}
            </button>
          ))}
        </div>
      )}

      <section className={`feedback${picked ? (correct ? ' ok' : ' oops') : ''}`} aria-live="polite">
        {picked && (
          <>
            <strong className="verdict">{correct ? '正解！' : 'おしい！'}</strong>
            {isCountry(answer) ? (
              <>
                <Flag country={answer} alt="" />
                <CountryName country={answer} capital={isCapital} />
              </>
            ) : (
              <>
                <PrefectureShape prefecture={answer} label="" />
                <PrefectureName prefecture={answer} capital={isCapital} />
              </>
            )}
            {mode === 'pref-find' && !correct && (
              <span className="picked-note">
                正解は緑の所。
                <br />
                選んだのは{picked.name}
              </span>
            )}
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
