import type { Country } from '../countries';
import map from '../data/world-map.json';

interface Area {
  d: string;
  /** x, y, 幅, 高さ（遠くの領土は入れない） */
  box: number[];
}

const AREAS: Readonly<Record<string, Area>> = map.countries;

/** 拡大した絵を置く枠（世界地図の下） */
const FRAME = { y: map.h + 16, w: map.w, h: 330 };
/** 拡大する範囲の高さの最小。小さい国でも、まわりの国が見えるようにする */
const MIN_ZOOM_H = 28;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/** 国のまわりの、枠と同じ縦横比の範囲 */
function zoomOn(code: string) {
  const [x, y, w, h] = AREAS[code].box;
  const ratio = FRAME.w / FRAME.h;
  const zh = Math.max(MIN_ZOOM_H, h * 1.5, (w * 1.5) / ratio);
  const zw = zh * ratio;
  return { x: clamp(x + w / 2 - zw / 2, 0, map.w - zw), y: clamp(y + h / 2 - zh / 2, 0, map.h - zh), w: zw, h: zh };
}

/** 世界地図。1つの国だけ色を塗る。zoom を付けると、その国のまわりを下の枠に拡大して見せる */
export function WorldMap({ country, label, zoom }: { country: Country; label: string; zoom?: boolean }) {
  const z = zoomOn(country.code);
  const k = FRAME.h / z.h;
  const lands = (
    <>
      {map.others.map((d, i) => (
        <path key={i} className="land" fillRule="evenodd" d={d} />
      ))}
      {Object.entries(AREAS).map(([code, { d }]) => (
        <path key={code} className={code === country.code ? 'land is-target' : 'land'} fillRule="evenodd" d={d} />
      ))}
    </>
  );

  return (
    <svg
      className="world-map"
      viewBox={`-4 -4 ${map.w + 8} ${(zoom ? FRAME.y + FRAME.h : map.h) + 8}`}
      role="img"
      aria-label={label}
    >
      {lands}
      {zoom && (
        <>
          <clipPath id="zoom">
            <rect y={FRAME.y} width={FRAME.w} height={FRAME.h} rx="14" />
          </clipPath>
          <rect className="map-ring" x={z.x} y={z.y} width={z.w} height={z.h} rx="3" />
          <g clipPath="url(#zoom)">
            <rect className="map-sea" y={FRAME.y} width={FRAME.w} height={FRAME.h} />
            <g transform={`translate(0 ${FRAME.y}) scale(${k}) translate(${-z.x} ${-z.y})`}>{lands}</g>
          </g>
          <rect className="map-ring" y={FRAME.y} width={FRAME.w} height={FRAME.h} rx="14" />
        </>
      )}
    </svg>
  );
}
