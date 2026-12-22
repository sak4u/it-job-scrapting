import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';

export const LoadingBlock = ({ label = 'Loading data…', compact = false }: { label?: string; compact?: boolean }) => (
  <div className={`flex items-center justify-center gap-2 text-ink-500 ${compact ? 'py-6' : 'py-16'}`}>
    <Loader2 className="h-5 w-5 animate-spin text-brand-600" aria-hidden />
    <span className="text-sm">{label}</span>
  </div>
);

export const ErrorBlock = ({
  message,
  onRetry,
  compact = false,
}: {
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}) => (
  <div className={`flex flex-col items-center justify-center gap-3 text-center ${compact ? 'py-6' : 'py-14'}`}>
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">
      <AlertTriangle className="h-5 w-5" aria-hidden />
    </span>
    <div>
      <p className="text-sm font-semibold text-ink-900">Could not load this data</p>
      <p className="mx-auto mt-1 max-w-xl text-sm text-ink-500">{message}</p>
    </div>
    {onRetry && (
      <button type="button" className="btn-secondary" onClick={onRetry}>
        <RefreshCw className="h-4 w-4" aria-hidden /> Try again
      </button>
    )}
  </div>
);

export const EmptyBlock = ({
  title = 'No data available',
  message,
  action,
}: {
  title?: string;
  message?: string;
  action?: ReactNode;
}) => (
  <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-100 text-ink-500">
      <Inbox className="h-5 w-5" aria-hidden />
    </span>
    <div>
      <p className="text-sm font-semibold text-ink-900">{title}</p>
      {message && <p className="mx-auto mt-1 max-w-md text-sm text-ink-500">{message}</p>}
    </div>
    {action}
  </div>
);
