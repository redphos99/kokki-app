import type { Shape } from '../countries';

/** 国や都道府県の形。大きさは CSS で決める */
export function ShapeSvg({ shape: { w, h, d }, label }: { shape: Shape; label: string }) {
  return (
    <svg className="shape" viewBox={`-4 -4 ${w + 8} ${h + 8}`} role="img" aria-label={label}>
      <path fillRule="evenodd" d={d} />
    </svg>
  );
}
