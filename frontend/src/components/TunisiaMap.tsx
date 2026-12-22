import { useMemo, useState } from 'react';
import geoData from '../data/tunisia-governorates.json';
import type { GovernorateCount } from '../types/api';
import { formatNumber, formatPercent, governorateMatches } from '../utils/format';

interface Feature {
  type: 'Feature';
  properties: { name: string; iso: string };
  geometry: { type: 'MultiPolygon'; coordinates: number[][][][] };
}

const features = (geoData as { features: Feature[] }).features;

const palette = ['#d1fae9', '#a7f3d5', '#6ee7bb', '#34d39e', '#10b883', '#047857'];

const buildPaths = () => {
  const all = features.flatMap((feature) => feature.geometry.coordinates.flat(2));
  const xs = all.map(([x]) => x);
  const ys = all.map(([, y]) => y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const width = 760;
  const height = 900;
  const scale = Math.min(width / (maxX - minX), height / (maxY - minY));
  const offsetX = (width - (maxX - minX) * scale) / 2;
  const offsetY = (height - (maxY - minY) * scale) / 2;
  const project = (x: number, y: number): [number, number] => [
    offsetX + (x - minX) * scale,
    offsetY + (maxY - y) * scale,
  ];
  const paths = features.map((feature) => {
    const rings = feature.geometry.coordinates.flatMap((polygon) =>
      polygon.map((ring) => {
        const points = ring.map(([x, y]) => project(x, y));
        return `${points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} Z`;
      }),
    );
    return { name: feature.properties.name, iso: feature.properties.iso, d: rings.join(' ') };
  });
  return { paths, width, height };
};

const { paths, width, height } = buildPaths();

export const TunisiaMap = ({
  data,
  selected,
  onSelect,
}: {
  data: GovernorateCount[];
  selected?: string | null;
  onSelect?: (governorate: string) => void;
}) => {
  const [hovered, setHovered] = useState<string | null>(null);
  const counts = useMemo(() => new Map(data.map((item) => [item.governorate, item])), [data]);
  const max = Math.max(1, ...data.map((item) => item.count));
  const extra = data.filter((item) => item.governorate === 'Remote' || item.governorate === 'Unknown');

  const fillFor = (name: string): string => {
    const item = data.find((entry) => governorateMatches(entry.governorate, name));
    if (!item || item.count === 0) return '#eef2f6';
    const index = Math.min(palette.length - 1, Math.floor((item.count / max) * (palette.length - 1)));
    return palette[Math.max(0, index)];
  };

  const active = hovered || selected;
  const activeItem = active ? counts.get(active) : undefined;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[360px] w-full sm:h-[420px]"
            role="img"
            aria-label="Choropleth map of active IT job advertisements by Tunisian governorate"
          >
            <title>Active IT job advertisements by Tunisian governorate</title>
            {paths.map((path) => {
              const item = data.find((entry) => governorateMatches(entry.governorate, path.name));
              const isActive = active ? governorateMatches(active, path.name) : false;
              return (
                <path
                  key={path.name}
                  d={path.d}
                  fill={fillFor(path.name)}
                  fillRule="evenodd"
                  stroke={isActive ? '#101b2b' : '#ffffff'}
                  strokeWidth={isActive ? 2 : 1}
                  tabIndex={0}
                  role="button"
                  aria-label={`${path.name}: ${item ? `${item.count} advertisements` : 'no data'}`}
                  className="cursor-pointer transition-opacity hover:opacity-80 focus:outline-none"
                  onMouseEnter={() => setHovered(path.name)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(path.name)}
                  onBlur={() => setHovered(null)}
                  onClick={() => onSelect?.(path.name)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelect?.(path.name);
                    }
                  }}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute left-2 top-2 rounded-lg bg-white/95 px-3 py-2 text-xs shadow-card ring-1 ring-ink-100">
            <p className="font-semibold text-ink-900">{active || 'Hover a governorate'}</p>
            <p className="text-ink-500">
              {activeItem
                ? `${formatNumber(activeItem.count)} advertisement${activeItem.count === 1 ? '' : 's'} · ${formatPercent(activeItem.percentage)} of active`
                : 'Select to filter advertisements'}
            </p>
          </div>
        </div>
        <div className="flex w-full flex-col justify-between gap-4 sm:w-48">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Advertisement density</p>
            <div className="mt-2 flex items-center gap-1">
              {palette.map((color) => (
                <span key={color} className="h-3 w-6 rounded-sm" style={{ backgroundColor: color }} />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-ink-400">
              <span>Fewer</span>
              <span>More</span>
            </div>
          </div>
          <div className="space-y-2">
            {extra.map((item) => (
              <button
                key={item.governorate}
                type="button"
                onClick={() => onSelect?.(item.governorate)}
                className={`w-full rounded-lg border px-3 py-2 text-left text-xs ${
                  selected === item.governorate ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-700 hover:bg-ink-50'
                }`}
              >
                <span className="block font-semibold">{item.governorate}</span>
                <span className={selected === item.governorate ? 'text-ink-200' : 'text-ink-500'}>
                  {formatNumber(item.count)} {item.count === 1 ? 'ad' : 'ads'} · {formatPercent(item.percentage)}
                </span>
              </button>
            ))}
          </div>
          <p className="text-[10px] leading-relaxed text-ink-400">
            Boundaries: geoBoundaries (ODbL 1.0), simplified. Illustrative only.
          </p>
        </div>
      </div>
    </div>
  );
};
