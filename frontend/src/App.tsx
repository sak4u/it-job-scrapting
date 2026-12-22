import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LoadingBlock } from './components/States';

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })));
const JobsPage = lazy(() => import('./pages/JobsPage').then((module) => ({ default: module.JobsPage })));
const JobDetailPage = lazy(() => import('./pages/JobDetailPage').then((module) => ({ default: module.JobDetailPage })));
const OccupationsPage = lazy(() => import('./pages/OccupationsPage').then((module) => ({ default: module.OccupationsPage })));
const SkillsPage = lazy(() => import('./pages/SkillsPage').then((module) => ({ default: module.SkillsPage })));
const CompaniesPage = lazy(() => import('./pages/CompaniesPage').then((module) => ({ default: module.CompaniesPage })));
const GovernoratesPage = lazy(() => import('./pages/GovernoratesPage').then((module) => ({ default: module.GovernoratesPage })));
const TrendsPage = lazy(() => import('./pages/TrendsPage').then((module) => ({ default: module.TrendsPage })));
const SourcesPage = lazy(() => import('./pages/SourcesPage').then((module) => ({ default: module.SourcesPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })));

const NotFoundPage = () => (
  <div className="card mx-auto max-w-lg p-8 text-center">
    <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">404</p>
    <h2 className="mt-2 text-xl font-semibold text-ink-950">Page not found</h2>
    <p className="mt-2 text-sm text-ink-500">The page you requested does not exist in JMIT.</p>
    <Link to="/" className="btn-primary mt-5">Back to dashboard</Link>
  </div>
);

export const App = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route index element={<Suspense fallback={<LoadingBlock label="Loading dashboard…" />}><DashboardPage /></Suspense>} />
      <Route path="jobs" element={<Suspense fallback={<LoadingBlock />}><JobsPage /></Suspense>} />
      <Route path="jobs/:id" element={<Suspense fallback={<LoadingBlock />}><JobDetailPage /></Suspense>} />
      <Route path="occupations" element={<Suspense fallback={<LoadingBlock />}><OccupationsPage /></Suspense>} />
      <Route path="skills" element={<Suspense fallback={<LoadingBlock />}><SkillsPage /></Suspense>} />
      <Route path="companies" element={<Suspense fallback={<LoadingBlock />}><CompaniesPage /></Suspense>} />
      <Route path="locations" element={<Suspense fallback={<LoadingBlock />}><GovernoratesPage /></Suspense>} />
      <Route path="trends" element={<Suspense fallback={<LoadingBlock />}><TrendsPage /></Suspense>} />
      <Route path="sources" element={<Suspense fallback={<LoadingBlock />}><SourcesPage /></Suspense>} />
      <Route path="settings" element={<Suspense fallback={<LoadingBlock />}><SettingsPage /></Suspense>} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
);
