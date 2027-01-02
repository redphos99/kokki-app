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

/** 日本地図。1つの県だけ色を塗り、小さい県はまわりを円の中に拡大して見せる */
export function JapanMap({ prefecture, label }: { prefecture: Prefecture; label: string }) {
  const { box } = AREAS[prefecture.code];
  const size = Math.max(box[2], box[3]);
  const x = box[0] + box[2] / 2;
  const y = box[1] + box[3] / 2;
  const r = Math.max(50, size * 0.8);
  const [ix, iy, iw, ih] = map.inset;

  const lands = Object.entries(AREAS).map(([code, { d }]) => (
    <path key={code} className={code === prefecture.code ? 'land is-target' : 'land'} fillRule="evenodd" d={d} />
  ));

  return (
    <svg className="japan-map" viewBox={`-12 -12 ${map.w + 24} ${map.h + 24}`} role="img" aria-label={label}>
      <clipPath id="lens">
        <circle cx={LENS.x} cy={LENS.y} r={LENS.r} />
      </clipPath>
      <rect className="map-frame" x={ix} y={iy} width={iw} height={ih} rx="12" />
      {lands}
      {size < LENS_MAX_SIZE && (
        <>
          <circle className="map-ring" cx={x} cy={y} r={r} />
          <g clipPath="url(#lens)">
            <circle className="map-sea" cx={LENS.x} cy={LENS.y} r={LENS.r} />
            <g transform={`translate(${LENS.x} ${LENS.y}) scale(${LENS.r / r}) translate(${-x} ${-y})`}>{lands}</g>
          </g>
          <circle className="map-ring" cx={LENS.x} cy={LENS.y} r={LENS.r} />
        </>
      )}
    </svg>
  );
}
