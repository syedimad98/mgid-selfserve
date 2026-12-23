export function StatusBadge({ status }: { status?: string | null }) {
  const normalized = (status || 'unknown').toLowerCase();

  const styles =
    normalized === 'active' || normalized === 'connected'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : normalized === 'paused' || normalized === 'onmoderation'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : normalized === 'rejected' || normalized === 'error' || normalized === 'blocked' || normalized === 'deleted'
          ? 'bg-rose-50 text-rose-700 border-rose-200'
          : 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles}`}>
      {status || 'unknown'}
    </span>
  );
}
