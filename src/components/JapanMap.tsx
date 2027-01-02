import { useState, type MouseEvent, type ReactNode } from 'react';
import map from '../data/japan-map.json';
import type { Prefecture } from '../prefectures';

interface Area {
  d: string;
  /** x, y, 幅, 高さ */
  box: number[];
}

const AREAS: Readonly<Record<string, Area>> = map.prefectures;

/** 拡大した絵を置く円（太平洋の空いた所） */
const LENS = { x: 816, y: 814, r: 178 };
/** これより大きい県は、拡大しなくても見える */
const LENS_MAX_SIZE = 160;

const VIEW_BOX = `-12 -12 ${map.w + 24} ${map.h + 24}`;

interface Focus {
  x: number;
  y: number;
  r: number;
}

/** 県のまわりを拡大する範囲。大きい県は拡大しない */
function focusOn(code: string): Focus | null {
  const [x, y, w, h] = AREAS[code].box;
  const size = Math.max(w, h);
  return size < LENS_MAX_SIZE ? { x: x + w / 2, y: y + h / 2, r: Math.max(50, size * 0.8) } : null;
}

/** focus の範囲に丸を付け、同じ所を円の中に拡大して見せる */
function Lens({ focus: { x, y, r }, children }: { focus: Focus; children: ReactNode }) {
  return (
    <>
      <clipPath id="lens">
        <circle cx={LENS.x} cy={LENS.y} r={LENS.r} />
      </clipPath>
      <circle className="map-ring" cx={x} cy={y} r={r} />
      <g className="map-lens" clipPath="url(#lens)">
        <circle className="map-sea" cx={LENS.x} cy={LENS.y} r={LENS.r} />
        <g transform={`translate(${LENS.x} ${LENS.y}) scale(${LENS.r / r}) translate(${-x} ${-y})`}>{children}</g>
      </g>
      <circle className="map-ring" cx={LENS.x} cy={LENS.y} r={LENS.r} />
    </>
  );
}

/** 日本地図。1つの県だけ色を塗り、小さい県はまわりを円の中に拡大して見せる */
export function JapanMap({ prefecture, label }: { prefecture: Prefecture; label: string }) {
  const focus = focusOn(prefecture.code);
  const [ix, iy, iw, ih] = map.inset;

  const lands = Object.entries(AREAS).map(([code, { d }]) => (
    <path key={code} className={code === prefecture.code ? 'land is-target' : 'land'} fillRule="evenodd" d={d} />
  ));

  return (
    <svg className="japan-map" viewBox={VIEW_BOX} role="img" aria-label={label}>
      <rect className="map-frame" x={ix} y={iy} width={iw} height={ih} rx="12" />
      {lands}
      {focus && <Lens focus={focus}>{lands}</Lens>}
    </svg>
  );
}

/** タップした所のまわりを拡大する半径 */
const TAP_RADIUS = 60;
const OKINAWA = '47';

/** タップで県を選ぶ日本地図。answer を渡すと答え合わせになり、もう選べない */
export function FindMap({ selected, answer, onSelect }: {
  selected: Prefecture | null;
  answer: Prefecture | null;
  onSelect: (code: string) => void;
}) {
  const [tapped, setTapped] = useState<Focus | null>(null);
  const [ix, iy, iw, ih] = map.inset;

  const onClick = (e: MouseEvent<SVGSVGElement>) => {
    const target = e.target as SVGElement;
    const code = target.dataset.code;
    const matrix = e.currentTarget.getScreenCTM();
    if (answer || !code || !matrix) return;
    onSelect(code);
    // 円の中で選び直したときは、拡大する場所を動かさない
    if (target.closest('.map-lens')) return;
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    setTapped(focusOn(code) && { x, y, r: TAP_RADIUS });
  };

  const stateOf = (code: string) => {
    if (code === answer?.code) return ' is-answer';
    if (code === selected?.code) return answer ? ' is-missed' : ' is-target';
    return '';
  };

  const areas = Object.entries(AREAS);
  const lands = areas.map(([code, { d }]) => (
    <path key={code} data-code={code} className={`land${stateOf(code)}`} fillRule="evenodd" d={d} />
  ));
  const focus = answer ? focusOn(answer.code) : tapped;

  return (
    <svg
      className={`japan-map find-map${answer ? ' is-done' : ''}`}
      viewBox={VIEW_BOX}
      role="img"
      aria-label="県を選ぶ日本地図"
      onClick={onClick}
    >
      {/* 海岸から少し外れても選べるように、見えない太い線を下に敷く */}
      {areas.map(([code, { d }]) => (
        <path key={code} data-code={code} className="tap-area" d={d} />
      ))}
      <rect className="map-frame" data-code={OKINAWA} x={ix} y={iy} width={iw} height={ih} rx="12" />
      {lands}
      {focus && <Lens focus={focus}>{lands}</Lens>}
    </svg>
  );
}
