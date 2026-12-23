import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save } from 'lucide-react';
import { teasersApi } from '../../api/teasers.api';
import { useAccount } from '../../context/AccountContext';
import { useToast } from '../../context/ToastContext';
import { AppApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, ErrorState } from '../../components/common/States';

export function TeaserDetailPage() {
  const { teaserId } = useParams();
  const id = Number(teaserId);
  const { selectedClientId } = useAccount();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [priceOfClick, setPriceOfClick] = useState('');

  const teaserQuery = useQuery({
    queryKey: ['teaser-detail', selectedClientId, id],
    queryFn: async () => {
      const data = await teasersApi.get(id, selectedClientId);
      setPriceOfClick(data.priceOfClick ? String(data.priceOfClick) : '');
      return data;
    },
    enabled: Boolean(selectedClientId && id)
  });

  const updatePriceMutation = useMutation({
    mutationFn: () => teasersApi.updatePrice(id, Number(priceOfClick), selectedClientId),
    onSuccess: () => {
      showToast('Teaser CPC updated', 'success');
      queryClient.invalidateQueries({ queryKey: ['teaser-detail', selectedClientId, id] });
    },
    onError: (err) => {
      showToast(err instanceof AppApiError ? err.message : 'Failed to update CPC', 'error');
    }
  });

  if (teaserQuery.isLoading) return <LoadingState message="Loading teaser..." />;
  if (teaserQuery.isError) {
    return (
      <ErrorState
        message={teaserQuery.error instanceof AppApiError ? teaserQuery.error.message : 'Failed to load teaser'}
        onRetry={() => teaserQuery.refetch()}
      />
    );
  }

  const t = teaserQuery.data;
  if (!t) return null;

  return (
    <div className="space-y-6 max-w-4xl">
      <button
        onClick={() => navigate('/teasers')}
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Teasers
      </button>

      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-slate-900">{t.title || `Teaser #${t.id}`}</h1>
            <StatusBadge status={t.status?.code} />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            ID: {t.id} • Campaign #{t.campaignId}
          </p>
        </div>
        <Link
          to={`/statistics/teasers?teaserId=${t.id}`}
          className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          View Statistics
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          {t.imageLink && (
            <img src={t.imageLink} alt={t.title || ''} className="w-full h-48 object-cover rounded-lg border border-slate-200" />
          )}
          <div className="text-sm space-y-1">
            <p className="text-slate-500">Destination URL:</p>
            <a href={t.url || '#'} target="_blank" rel="noreferrer" className="text-blue-600 break-all hover:underline">
              {t.url}
            </a>
            {t.advertText && <p className="text-slate-700 pt-2">{t.advertText}</p>}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Update CPC (priceOfClick)</h2>
          <p className="text-xs text-slate-500">
            MGID API v2.0 PATCH /teasers/&#123;teaserId&#125; supports updating priceOfClick only.
          </p>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Price of Click (₹ INR)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={priceOfClick}
              onChange={(e) => setPriceOfClick(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            onClick={() => updatePriceMutation.mutate()}
            disabled={updatePriceMutation.isPending || !priceOfClick}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> {updatePriceMutation.isPending ? 'Saving...' : 'Update CPC'}
          </button>
        </div>
      </div>
    </div>
  );
}
