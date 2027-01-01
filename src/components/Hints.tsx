import { useState } from 'react';

/** その国の有名なもの。1つずつ、タップすると見える */
export function Hints({ hints }: { hints: string[] }) {
  const [opened, setOpened] = useState<number[]>([]);

  return (
    <div className="hints" aria-live="polite">
      {hints.map((hint, i) =>
        opened.includes(i) ? (
          <span key={i} className="hint-card is-open">
            {hint}
          </span>
        ) : (
          <button key={i} className="hint-card" onClick={() => setOpened([...opened, i])}>
            ヒント{i + 1}を見る
          </button>
        ),
      )}
    </div>
  );
}
