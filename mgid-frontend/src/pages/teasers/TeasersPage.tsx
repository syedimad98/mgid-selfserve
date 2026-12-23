import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw, Play, Pause, Trash2, Eye } from 'lucide-react';
import { teasersApi } from '../../api/teasers.api';
import { useAccount } from '../../context/AccountContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, EmptyState, ErrorState } from '../../components/common/States';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export function TeasersPage() {
  const { selectedClientId } = useAccount();
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const isAdmin = user?.role === 'admin';
  const [viewMode, setViewMode] = useState<'local' | 'account'>('local');
  const [campaignIdFilter, setCampaignIdFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [statusTarget, setStatusTarget] = useState<{ id: number; status: 'active' | 'paused' } | null>(null);

  const localQuery = useQuery({
    queryKey: ['teasers-local', selectedClientId],
    queryFn: () => teasersApi.listLocal(selectedClientId),
    enabled: Boolean(selectedClientId && viewMode === 'local')
  });

  const accountFilters: Record<string, unknown> = {};
  if (campaignIdFilter.trim()) {
    accountFilters.campaignIds = [Number(campaignIdFilter.trim())];
  } else {
    accountFilters.status = [statusFilter || 'active'];
  }

  const accountQuery = useQuery({
    queryKey: ['teasers-account', selectedClientId, campaignIdFilter, statusFilter],
    queryFn: () =>
      teasersApi.list({
        clientId: selectedClientId,
        limit: 50,
        offset: 0,
        filters: accountFilters
      }),
    enabled: Boolean(selectedClientId && isAdmin && viewMode === 'account')
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'active' | 'paused' }) =>
      teasersApi.changeStatus(id, status, selectedClientId),
    onSuccess: (res) => {
      showToast(`Teaser status: ${res.status}`, 'success');
      setStatusTarget(null);
      queryClient.invalidateQueries({ queryKey: ['teasers-local'] });
      queryClient.invalidateQueries({ queryKey: ['teasers-account'] });
    },
    onError: (err) => {
      showToast(err instanceof AppApiError ? err.message : 'Failed to update teaser status', 'error');
      setStatusTarget(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => teasersApi.remove(id, selectedClientId),
    onSuccess: () => {
      showToast('Teaser deleted', 'success');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['teasers-local'] });
      queryClient.invalidateQueries({ queryKey: ['teasers-account'] });
    },
    onError: (err) => {
      showToast(err instanceof AppApiError ? err.message : 'Failed to delete teaser', 'error');
      setDeleteTarget(null);
    }
  });

  const syncMutation = useMutation({
    mutationFn: () => teasersApi.syncLocal(selectedClientId),
    onSuccess: (updated) => {
      queryClient.setQueryData(['teasers-local', selectedClientId], updated);
      showToast('Teasers synced with MGID', 'success');
    },
    onError: (err) => {
      showToast(err instanceof AppApiError ? err.message : 'Failed to sync teasers', 'error');
    }
  });

  if (!selectedClientId) {
    return <EmptyState title="No MGID Account Selected" description="Connect an MGID account first." />;
  }

  const handleRefresh = () => {
    if (viewMode === 'local') {
      syncMutation.mutate();
    } else {
      activeQuery.refetch();
    }
  };

  const activeQuery = viewMode === 'local' ? localQuery : accountQuery;

  const localRows = (localQuery.data || [])
    .filter((t) => {
      if (campaignIdFilter.trim() && t.campaignId !== Number(campaignIdFilter.trim())) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      return true;
    })
    .map((t) => ({
      id: t.mgidTeaserId,
      campaignId: t.campaignId,
      title: t.title,
      url: t.destinationUrl,
      status: t.status
    }));

  const accountRows = (accountQuery.data?.data || []).map((t) => ({
    id: t.id,
    campaignId: t.campaignId ?? null,
    title: t.title || `Teaser #${t.id}`,
    url: t.url || '',
    status: t.status?.code || 'unknown'
  }));

  const rows = viewMode === 'local' ? localRows : accountRows;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Teasers</h1>
          <p className="text-sm text-slate-500">
            {viewMode === 'local'
              ? 'Teasers created and managed by your user in AdBliss'
              : 'All teasers in the connected MGID account (Admin view)'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium">
              <button
                onClick={() => setViewMode('local')}
                className={`px-3 py-1.5 rounded-md ${viewMode === 'local' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
              >
                My Teasers
              </button>
              <button
                onClick={() => setViewMode('account')}
                className={`px-3 py-1.5 rounded-md ${viewMode === 'account' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
              >
                All MGID Account
              </button>
            </div>
          )}
          <button
            onClick={handleRefresh}
            disabled={syncMutation.isPending}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            {syncMutation.isPending ? 'Syncing...' : 'Refresh'}
          </button>
          <Link
            to="/teasers/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" /> Create Teaser
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <input
          type="number"
          value={campaignIdFilter}
          onChange={(e) => setCampaignIdFilter(e.target.value)}
          placeholder="Filter by Campaign ID..."
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm w-52"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="onModeration">On Moderation</option>
          <option value="rejected">Rejected</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      {activeQuery.isLoading ? (
        <LoadingState message="Loading teasers..." />
      ) : activeQuery.isError ? (
        <ErrorState
          message={activeQuery.error instanceof AppApiError ? activeQuery.error.message : 'Failed to load teasers'}
          onRetry={() => activeQuery.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState title="No teasers found" description="Create a teaser through AdBliss or adjust your filters." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">MGID ID</th>
                  <th className="px-4 py-3 font-semibold">Title & URL</th>
                  <th className="px-4 py-3 font-semibold">Campaign</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{t.id}</td>
                    <td className="px-4 py-3">
                      <Link to={`/teasers/${t.id}`} className="font-medium text-slate-900 hover:text-blue-600">
                        {t.title}
                      </Link>
                      <p className="text-xs text-slate-500 truncate max-w-xs">{t.url}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{t.campaignId ?? '—'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/teasers/${t.id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        {t.status === 'active' ? (
                          <button
                            onClick={() => setStatusTarget({ id: t.id, status: 'paused' })}
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                            title="Pause teaser"
                          >
                            <Pause className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => setStatusTarget({ id: t.id, status: 'active' })}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                            title="Activate teaser"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => setDeleteTarget(t.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Delete teaser"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.status === 'active' ? 'Activate Teaser?' : 'Pause Teaser?'}
        description={`Confirm setting Teaser #${statusTarget?.id} to ${statusTarget?.status}.`}
        confirmLabel="Confirm"
        variant="primary"
        isLoading={statusMutation.isPending}
        onConfirm={() => statusTarget && statusMutation.mutate(statusTarget)}
        onCancel={() => setStatusTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Teaser?"
        description={`Are you sure you want to delete Teaser #${deleteTarget}?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
