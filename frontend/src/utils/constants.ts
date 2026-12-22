export const GOVERNORATES = [
  'Tunis',
  'Ariana',
  'Ben Arous',
  'La Manouba',
  'Nabeul',
  'Bizerte',
  'Béja',
  'Jendouba',
  'Le Kef',
  'Siliana',
  'Zaghouan',
  'Kairouan',
  'Kasserine',
  'Sidi Bouzid',
  'Sousse',
  'Monastir',
  'Mahdia',
  'Sfax',
  'Gabès',
  'Médenine',
  'Tataouine',
  'Gafsa',
  'Tozeur',
  'Kébili',
] as const;

export const EXTRA_LOCATIONS = ['Remote', 'Unknown'] as const;

export const EXPERIENCE_LEVELS = [
  { value: 'internship', label: 'Internship' },
  { value: 'junior', label: 'Junior (0–2 years)' },
  { value: 'mid', label: 'Mid-level (2–5 years)' },
  { value: 'senior', label: 'Senior (5+ years)' },
  { value: 'lead', label: 'Lead / Principal' },
  { value: 'unspecified', label: 'Unspecified' },
];

export const CONTRACT_TYPES = [
  { value: 'cdi', label: 'CDI (permanent)' },
  { value: 'cdd', label: 'CDD (fixed-term)' },
  { value: 'sivp', label: 'SIVP' },
  { value: 'civp', label: 'CIVP' },
  { value: 'internship', label: 'Internship / PFE' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'temporary', label: 'Temporary / Interim' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'full_time', label: 'Full-time' },
  { value: 'unspecified', label: 'Unspecified' },
];

export const SALARY_PERIODS = ['month', 'year'] as const;

export const CHART_COLORS = [
  '#05966b',
  '#2563eb',
  '#7c3aed',
  '#d97706',
  '#dc2626',
  '#0891b2',
  '#4f46e5',
  '#be185d',
  '#65a30d',
  '#b45309',
];
