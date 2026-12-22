import type { ReactNode } from 'react';

type Tone = 'brand' | 'amber' | 'red' | 'slate' | 'blue' | 'violet';

const tones: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200',
  amber: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
  slate: 'bg-ink-100 text-ink-700 ring-1 ring-inset ring-ink-200',
  blue: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200',
  violet: 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200',
};

export const Badge = ({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) => (
  <span className={`chip ${tones[tone]}`}>{children}</span>
);
