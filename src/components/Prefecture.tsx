import { PREFECTURE_SHAPES, type Prefecture } from '../prefectures';
import { ShapeSvg } from './ShapeSvg';

export function PrefectureShape({ prefecture, label }: { prefecture: Prefecture; label: string }) {
  return <ShapeSvg shape={PREFECTURE_SHAPES[prefecture.code]} label={label} />;
}

/** capital を付けると県庁所在地、famous を付けると有名なものも出す */
export function PrefectureName({ prefecture, capital, famous }: {
  prefecture: Prefecture;
  capital?: boolean;
  famous?: boolean;
}) {
  return (
    <span className="country-name">
      <span className="common">{prefecture.name}</span>
      {capital && <span className="capital">県庁所在地：{prefecture.capital}</span>}
      {famous && <span className="formal">{prefecture.hints.join('・')}</span>}
    </span>
  );
}
