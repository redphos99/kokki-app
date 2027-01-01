import { flagUrl, SHAPES, type Country } from '../countries';

export function Flag({ country, alt }: { country: Country; alt: string }) {
  return <img className="flag" src={flagUrl(country.code)} alt={alt} draggable={false} />;
}

export function CountryShape({ country, label }: { country: Country; label: string }) {
  const { w, h, d } = SHAPES[country.code];
  return (
    <svg className="shape" viewBox={`-4 -4 ${w + 8} ${h + 8}`} role="img" aria-label={label}>
      <path fillRule="evenodd" d={d} />
    </svg>
  );
}

/** 通称を大きく、その下に正式名称を小さく。同じ国は1行だけにする。capital を付けると首都も出す */
export function CountryName({ country, capital }: { country: Country; capital?: boolean }) {
  return (
    <span className="country-name">
      <span className="common">{country.name}</span>
      {country.formal !== country.name && <span className="formal">{country.formal}</span>}
      {capital && <span className="capital">首都：{country.capital}</span>}
    </span>
  );
}
