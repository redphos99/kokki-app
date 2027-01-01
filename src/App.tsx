import { useState } from 'react';
import { generateQuestions, type Answer, type Mode, type Question } from './quiz';
import { HomeScreen } from './screens/HomeScreen';
import { QuizScreen } from './screens/QuizScreen';
import { ResultScreen } from './screens/ResultScreen';

type Screen =
  | { name: 'home' }
  | { name: 'quiz'; mode: Mode; questions: Question[] }
  | { name: 'result'; mode: Mode; answers: Answer[] };

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });

  const show = (next: Screen) => {
    window.scrollTo(0, 0);
    setScreen(next);
  };
  const start = (mode: Mode) => show({ name: 'quiz', mode, questions: generateQuestions(mode) });
  const home = () => show({ name: 'home' });

  switch (screen.name) {
    case 'home':
      return <HomeScreen onStart={start} />;
    case 'quiz':
      return (
        <QuizScreen
          mode={screen.mode}
          questions={screen.questions}
          onFinish={(answers) => show({ name: 'result', mode: screen.mode, answers })}
          onQuit={home}
        />
      );
    case 'result':
      return (
        <ResultScreen
          mode={screen.mode}
          answers={screen.answers}
          onRetry={() => start(screen.mode)}
          onHome={home}
        />
      );
  }
}
