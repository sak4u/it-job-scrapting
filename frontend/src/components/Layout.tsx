import {
  Briefcase,
  Building2,
  Database,
  LayoutDashboard,
  Layers,
  MapPin,
  Menu,
  Settings,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useHealth } from '../hooks/useApi';
import { DataModeBanner } from './DataModeBanner';

const navigation = [
  {
    label: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Explore',
    items: [
      { to: '/jobs', label: 'Job advertisements', icon: Briefcase },
      { to: '/occupations', label: 'Occupations', icon: Layers },
      { to: '/skills', label: 'Skills', icon: Wrench },
      { to: '/companies', label: 'Companies', icon: Building2 },
      { to: '/locations', label: 'Governorates', icon: MapPin },
    ],
  },
  {
    label: 'Market intelligence',
    items: [
      { to: '/trends', label: 'Trends & salaries', icon: TrendingUp },
      { to: '/sources', label: 'Data sources', icon: Database },
    ],
  },
  {
    label: 'Administration',
    items: [{ to: '/settings', label: 'Settings & ingestion', icon: Settings }],
  },
];

const titles: Record<string, string> = {
  '/': 'Dashboard',
  '/jobs': 'Job advertisements',
  '/occupations': 'Occupation analytics',
  '/skills': 'Skills analytics',
  '/companies': 'Company analytics',
  '/locations': 'Geographic analytics',
  '/trends': 'Trends & salaries',
  '/sources': 'Data sources',
  '/settings': 'Settings & ingestion',
};

export const Layout = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const health = useHealth();
  const title = location.pathname.startsWith('/jobs/')
    ? 'Job advertisement'
    : titles[location.pathname] || 'JMIT';

  const healthTone = health.isError
    ? 'bg-red-500'
    : health.data?.status === 'ok'
      ? 'bg-brand-500'
      : 'bg-amber-500';
  const healthLabel = health.isError
    ? 'API unreachable'
    : health.data?.status === 'ok'
      ? 'API healthy'
      : 'API degraded';

  const sidebar = (
    <div className="flex h-full flex-col bg-ink-950 text-ink-200">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-sm font-black text-ink-950">
          JM
        </span>
        <div>
          <p className="text-sm font-bold tracking-wide text-white">JMIT</p>
          <p className="text-[10px] uppercase tracking-widest text-ink-400">Tunisia job intelligence</p>
        </div>
      </div>
      <nav className="no-scrollbar flex-1 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {navigation.map((group) => (
          <div key={group.label} className="mt-3">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-ink-500">{group.label}</p>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={'end' in item ? item.end : false}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `mt-0.5 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                    isActive ? 'bg-brand-500/15 font-semibold text-brand-300' : 'text-ink-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 px-5 py-4">
        <p className="text-[11px] leading-relaxed text-ink-400">
          Authorised public feeds only. Counts are deduplicated advertisements, not vacancies.
        </p>
        <p className="mt-2 text-[10px] text-ink-500">JMIT v1.0 · Tunisia</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ink-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink-950/60"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-64 shadow-xl">
            <button
              type="button"
              className="absolute right-3 top-4 z-10 rounded-md p-1 text-ink-300 hover:bg-white/10"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-ink-100 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                className="btn-ghost -ml-2 p-2 lg:hidden"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="truncate text-sm font-semibold text-ink-950">{title}</h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="hidden items-center gap-1.5 text-xs text-ink-500 sm:flex">
                <span className={`h-2 w-2 rounded-full ${healthTone}`} aria-hidden />
                {healthLabel}
              </span>
              <a href="/api/docs" target="_blank" rel="noreferrer" className="text-xs font-semibold text-ink-600 hover:text-brand-700">
                API docs
              </a>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <DataModeBanner />
          <Outlet />
        </main>

        <footer className="mx-auto max-w-7xl px-4 pb-8 pt-4 text-[11px] leading-relaxed text-ink-400 sm:px-6 lg:px-8">
          <p>
            JMIT aggregates authorised public job feeds. Occupation and skill figures are deduplicated advertisement
            counts, not unique vacancies. Salary statistics exclude undisclosed salaries.
          </p>
          <p className="mt-1">
            Map boundaries: geoBoundaries gbOpen TUN ADM1 (OpenStreetMap / Wambacher), ODbL 1.0, simplified for display.
            Boundaries are illustrative and do not imply any political position.
          </p>
        </footer>
      </div>
    </div>
  );
};
