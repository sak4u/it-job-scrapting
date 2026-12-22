import type { TooltipProps } from 'recharts';

export const tooltipStyle = {
  borderRadius: 10,
  border: '1px solid #e9eef5',
  boxShadow: '0 8px 24px -12px rgba(16,27,43,0.25)',
  fontSize: 12,
};

export const numberTooltipFormatter = (value: number | string, name: string): [string, string] => [
  typeof value === 'number' ? value.toLocaleString('en-US') : String(value),
  name,
];

export const ChartTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-ink-100 bg-white px-3 py-2 shadow-card">
      <p className="mb-1 text-xs font-semibold text-ink-900">{label}</p>
      {payload.map((entry) => (
        <p key={`${entry.name}`} className="text-xs text-ink-600">
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          {entry.name}: <span className="font-semibold text-ink-900">{entry.value}</span>
        </p>
      ))}
    </div>
  );
};
