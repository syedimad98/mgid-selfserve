import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw, Play, Pause, Trash2, Eye, Search } from 'lucide-react';
import { campaignsApi } from '../../api/campaigns.api';
import { useAccount } from '../../context/AccountContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, EmptyState, ErrorState } from '../../components/common/States';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export function CampaignsPage() {
  const { selectedClientId } = useAccount();
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const isAdmin = user?.role === 'admin';
  const [viewMode, setViewMode] = useState<'local' | 'account'>('local');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [statusTarget, setStatusTarget] = useState<{ id: number; status: 'active' | 'paused' } | null>(null);

  const localQuery = useQuery({
    queryKey: ['campaigns-local', selectedClientId],
    queryFn: () => campaignsApi.listLocal(selectedClientId),
    enabled: Boolean(selectedClientId && viewMode === 'local')
  });

  const accountQuery = useQuery({
    queryKey: ['campaigns-account', selectedClientId, search, statusFilter, typeFilter],
    queryFn: () =>
      campaignsApi.list({
        clientId: selectedClientId,
        limit: 50,
        offset: 0,
        filters: {
          fields: ['name', 'showName', 'type', 'bidding', 'limits', 'schedule', 'status', 'createdAt'],
          ...(search ? { search } : {}),
          ...(statusFilter ? { statuses: [statusFilter] } : {}),
          ...(typeFilter ? { campaignTypes: [typeFilter] } : {})
        }
      }),
    enabled: Boolean(selectedClientId && isAdmin && viewMode === 'account')
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'active' | 'paused' }) =>
      campaignsApi.changeStatus(id, status, selectedClientId),
    onSuccess: (res) => {
      showToast(`Campaign status updated to ${res.status?.name || 'updated'}`, 'success');
      setStatusTarget(null);
      queryClient.invalidateQueries({ queryKey: ['campaigns-local'] });
      queryClient.invalidateQueries({ queryKey: ['campaigns-account'] });
    },
    onError: (err) => {
      showToast(err instanceof AppApiError ? err.message : 'Failed to update status', 'error');
      setStatusTarget(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => campaignsApi.remove(id, selectedClientId),
    onSuccess: () => {
      showToast('Campaign deleted', 'success');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['campaigns-local'] });
      queryClient.invalidateQueries({ queryKey: ['campaigns-account'] });
    },
    onError: (err) => {
      showToast(err instanceof AppApiError ? err.message : 'Failed to delete campaign', 'error');
      setDeleteTarget(null);
    }
  });

  const syncMutation = useMutation({
    mutationFn: () => campaignsApi.syncLocal(selectedClientId),
    onSuccess: (updated) => {
      queryClient.setQueryData(['campaigns-local', selectedClientId], updated);
      showToast('Campaigns synced with MGID', 'success');
    },
    onError: (err) => {
      showToast(err instanceof AppApiError ? err.message : 'Failed to sync campaigns', 'error');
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
    .filter((c) => {
      if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !String(c.mgidCampaignId).includes(search)) {
        return false;
      }
      if (statusFilter && c.status !== statusFilter) return false;
      if (typeFilter && c.type !== typeFilter) return false;
      return true;
    })
    .map((c) => ({
      id: c.mgidCampaignId,
      name: c.name,
      type: c.type,
      status: c.status,
      createdAt: c.createdAt
    }));

  const accountRows = (accountQuery.data?.data || []).map((c) => ({
    id: c.id,
    name: c.name || `Campaign #${c.id}`,
    type: c.type || '—',
    status: c.status?.name || 'unknown',
    createdAt: c.createdAt
  }));

  const rows = viewMode === 'local' ? localRows : accountRows;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Campaigns</h1>
          <p className="text-sm text-slate-500">
            {viewMode === 'local'
              ? 'Campaigns created and managed by your user in AdBliss'
              : 'All campaigns in the connected MGID account (Admin view)'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium">
              <button
                onClick={() => setViewMode('local')}
                className={`px-3 py-1.5 rounded-md ${viewMode === 'local' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
              >
                My Campaigns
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
            to="/campaigns/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" /> Create Campaign
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by campaign name or ID..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="ended">Ended</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
        >
          <option value="">All Types</option>
          <option value="product">Product</option>
          <option value="push">Push</option>
          <option value="content">Content</option>
          <option value="search_feed">Search Feed</option>
        </select>
      </div>

      {activeQuery.isLoading ? (
        <LoadingState message="Loading campaigns..." />
      ) : activeQuery.isError ? (
        <ErrorState
          message={activeQuery.error instanceof AppApiError ? activeQuery.error.message : 'Failed to load campaigns'}
          onRetry={() => activeQuery.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState title="No campaigns found" description="Create a campaign through AdBliss or adjust your filters." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">MGID ID</th>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{c.id}</td>
                    <td className="px-4 py-3">
                      <Link to={`/campaigns/${c.id}`} className="font-medium text-slate-900 hover:text-blue-600">
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-700 capitalize">{c.type}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/campaigns/${c.id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        {c.status === 'active' ? (
                          <button
                            onClick={() => setStatusTarget({ id: c.id, status: 'paused' })}
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                            title="Pause campaign"
                          >
                            <Pause className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => setStatusTarget({ id: c.id, status: 'active' })}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                            title="Activate campaign"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => setDeleteTarget(c.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Delete campaign"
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
        title={statusTarget?.status === 'active' ? 'Activate Campaign?' : 'Pause Campaign?'}
        description={`Are you sure you want to set Campaign #${statusTarget?.id} to ${statusTarget?.status}?`}
        confirmLabel={statusTarget?.status === 'active' ? 'Activate' : 'Pause'}
        variant="primary"
        isLoading={statusMutation.isPending}
        onConfirm={() => statusTarget && statusMutation.mutate(statusTarget)}
        onCancel={() => setStatusTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Campaign?"
        description={`Are you sure you want to move Campaign #${deleteTarget} to trash?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
