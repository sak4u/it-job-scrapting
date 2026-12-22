import { Database, FlaskConical, Info, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useOverview } from '../hooks/useApi';
import { formatDateTime, formatNumber } from '../utils/format';

export const DataModeBanner = () => {
  const { data, isLoading, isError } = useOverview();

  if (isLoading || isError || !data) return null;

  if (data.activeAdvertisements === 0) {
    return (
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden />
          <div>
            <p className="text-sm font-semibold">No advertisements collected yet</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Import an authorised CSV/JSON file or run a public-feed source to populate the dashboard.
            </p>
          </div>
        </div>
        <Link to="/settings" className="shrink-0 text-xs font-semibold text-slate-900 underline underline-offset-2">
          Go to ingestion
        </Link>
      </div>
    );
  }

  if (data.dataMode === 'demo' || data.dataMode === 'mixed') {
    return (
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
          <div>
            <p className="text-sm font-semibold">
              {data.dataMode === 'demo' ? 'Demo dataset — not real market data' : 'Mixed dataset — synthetic rows are included'}
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              {formatNumber(data.syntheticAdvertisements)} synthetic advertisement
              {data.syntheticAdvertisements === 1 ? '' : 's'} are currently in the active dataset. Figures are for
              product demonstration only.
            </p>
          </div>
        </div>
        <Link to="/sources" className="shrink-0 text-xs font-semibold text-amber-900 underline underline-offset-2">
          Review data sources
        </Link>
      </div>
    );
  }

  return (
    <div className="mb-6 flex flex-col gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-brand-950 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-5 w-5 shrink-0 text-brand-600" aria-hidden />
        <p className="text-sm">
          <span className="font-semibold">Live collected data.</span>{' '}
          {formatNumber(data.activeAdvertisements)} active advertisements from authorised public feeds.
        </p>
      </div>
      <p className="flex items-center gap-1 text-xs text-brand-800">
        <Info className="h-3.5 w-3.5" aria-hidden />
        Latest collection: {formatDateTime(data.latestCollectedAt)}
      </p>
    </div>
  );
};
