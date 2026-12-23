import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save } from 'lucide-react';
import { campaignsApi } from '../../api/campaigns.api';
import { teasersApi } from '../../api/teasers.api';
import { useAccount } from '../../context/AccountContext';
import { useToast } from '../../context/ToastContext';
import { AppApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, ErrorState } from '../../components/common/States';

export function CampaignDetailPage() {
  const { campaignId } = useParams();
  const id = Number(campaignId);
  const { selectedClientId } = useAccount();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');

  const campaignQuery = useQuery({
    queryKey: ['campaign-detail', selectedClientId, id],
    queryFn: async () => {
      const data = await campaignsApi.get(id, selectedClientId);
      setEditName(data.name || '');
      setEditPrice(data.bidding?.price ? String(data.bidding.price) : '');
      return data;
    },
    enabled: Boolean(selectedClientId && id)
  });

  const teasersQuery = useQuery({
    queryKey: ['campaign-teasers', selectedClientId, id],
    queryFn: () =>
      teasersApi.list({
        clientId: selectedClientId,
        limit: 20,
        offset: 0,
        filters: { campaignIds: [id] }
      }),
    enabled: Boolean(selectedClientId && id)
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      campaignsApi.update(
        id,
        {
          ...(editName.trim() ? { name: editName.trim() } : {}),
          ...(editPrice ? { bidding: { strategy: campaignQuery.data?.bidding?.strategy || 'manualBidding', price: Number(editPrice) } } : {})
        },
        selectedClientId
      ),
    onSuccess: () => {
      showToast('Campaign updated', 'success');
      queryClient.invalidateQueries({ queryKey: ['campaign-detail', selectedClientId, id] });
    },
    onError: (err) => {
      showToast(err instanceof AppApiError ? err.message : 'Failed to update campaign', 'error');
    }
  });

  if (campaignQuery.isLoading) return <LoadingState message="Loading campaign details..." />;
  if (campaignQuery.isError) {
    return (
      <ErrorState
        message={campaignQuery.error instanceof AppApiError ? campaignQuery.error.message : 'Failed to load campaign'}
        onRetry={() => campaignQuery.refetch()}
      />
    );
  }

  const c = campaignQuery.data;
  if (!c) return null;

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/campaigns')}
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Campaigns
      </button>

      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-slate-900">{c.name || `Campaign #${c.id}`}</h1>
            <StatusBadge status={c.status?.name} />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            ID: {c.id} • Type: {c.type} • Created: {c.createdAt ? new Date(c.createdAt).toLocaleString() : '—'}
          </p>
        </div>
        <Link
          to={`/statistics/campaigns?campaignId=${c.id}`}
          className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          View Statistics
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Edit Supported Fields</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Campaign Name</label>
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Bidding Price (₹ INR)</label>
            <input
              type="number"
              step="0.01"
              value={editPrice}
              onChange={(e) => setEditPrice(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            onClick={() => updateMutation.mutate()}
            disabled={updateMutation.isPending}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3 text-sm">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Configuration</h2>
          <div className="grid grid-cols-2 gap-2">
            <span className="text-slate-500">Show Name:</span>
            <span className="font-medium text-slate-900">{c.showName || '—'}</span>
            <span className="text-slate-500">Bidding Strategy:</span>
            <span className="font-medium text-slate-900">{c.bidding?.strategy || '—'}</span>
            <span className="text-slate-500">Bidding Price (CPC):</span>
            <span className="font-medium text-slate-900">
              {c.bidding?.price !== undefined && c.bidding?.price !== null ? `₹${c.bidding.price}` : '—'}
            </span>
            <span className="text-slate-500">Limit Type (Budget Type):</span>
            <span className="font-medium text-slate-900">{c.limits?.limitType || '—'}</span>
            <span className="text-slate-500">Daily Limit:</span>
            <span className="font-medium text-slate-900">
              {c.limits?.dailyLimit !== undefined && c.limits?.dailyLimit !== null
                ? c.limits?.limitType === 'budget'
                  ? `₹${c.limits.dailyLimit}`
                  : c.limits.dailyLimit
                : '—'}
            </span>
            <span className="text-slate-500">Overall Limit:</span>
            <span className="font-medium text-slate-900">
              {c.limits?.overallLimit !== undefined && c.limits?.overallLimit !== null
                ? c.limits?.limitType === 'budget'
                  ? `₹${c.limits.overallLimit}`
                  : c.limits.overallLimit
                : '—'}
            </span>
            <span className="text-slate-500">Start Date:</span>
            <span className="font-medium text-slate-900">{c.schedule?.startDate || '—'}</span>
            <span className="text-slate-500">End Date:</span>
            <span className="font-medium text-slate-900">{c.schedule?.endDate || '—'}</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Associated Teasers</h2>
          <Link to={`/teasers/new?campaignId=${c.id}`} className="text-xs font-medium text-blue-600 hover:underline">
            + Add Teaser
          </Link>
        </div>
        {teasersQuery.isLoading ? (
          <LoadingState />
        ) : (teasersQuery.data?.data || []).length === 0 ? (
          <p className="text-sm text-slate-500">No teasers in this campaign yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {(teasersQuery.data?.data || []).map((t) => (
              <div key={t.id} className="py-3 flex items-center justify-between">
                <div>
                  <Link to={`/teasers/${t.id}`} className="text-sm font-medium text-slate-900 hover:text-blue-600">
                    {t.title || `Teaser #${t.id}`}
                  </Link>
                  <p className="text-xs text-slate-500 truncate max-w-md">{t.url}</p>
                </div>
                <StatusBadge status={t.status?.code} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
