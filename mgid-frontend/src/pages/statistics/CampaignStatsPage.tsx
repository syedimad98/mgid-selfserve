import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { campaignsApi } from '../../api/campaigns.api';
import { useAccount } from '../../context/AccountContext';
import { AppApiError } from '../../api/client';
import { LoadingState, EmptyState, ErrorState } from '../../components/common/States';
import { toLocalIsoStart, toLocalIsoEnd } from '../../utils/dateRange';
import { getCachedStats, setCachedStats } from '../../utils/statsCache';

export function CampaignStatsPage() {
  const { selectedClientId } = useAccount();
  const [searchParams] = useSearchParams();
  const [campaignId, setCampaignId] = useState(searchParams.get('campaignId') || '');
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const [dateFrom, setDateFrom] = useState(weekAgo);
  const [dateTo, setDateTo] = useState(today);

  const localCampaignsQuery = useQuery({
    queryKey: ['stats-local-campaigns', selectedClientId],
    queryFn: () => campaignsApi.listLocal(selectedClientId),
    enabled: Boolean(selectedClientId)
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['campaign-stats', selectedClientId, campaignId, dateFrom, dateTo],
    queryFn: async () => {
      const cacheKey = `campaign_${selectedClientId}_${campaignId}_${dateFrom}_${dateTo}`;
      const cached = getCachedStats<Awaited<ReturnType<typeof campaignsApi.getStatistics>>>(cacheKey);
      if (cached) return cached;

      const fresh = await campaignsApi.getStatistics(Number(campaignId), {
        clientId: selectedClientId,
        filters: {
          dateRange: {
            dateFrom: toLocalIsoStart(dateFrom),
            dateTo: toLocalIsoEnd(dateTo)
          }
        }
      });
      setCachedStats(cacheKey, fresh);
      return fresh;
    },
    staleTime: 15 * 60 * 1000,
    enabled: Boolean(selectedClientId && campaignId)
  });

  const rows = (data?.data || []).filter((r) => {
    const day = String(r.day || '');
    return !day || (day >= dateFrom && day <= dateTo);
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Campaign Statistics</h1>
        <p className="text-sm text-slate-500">Daily performance breakdown for a specific campaign</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <select
          value={campaignId}
          onChange={(e) => {
            const val = e.target.value;
            setCampaignId(val);
            const selected = (localCampaignsQuery.data || []).find((c) => String(c.mgidCampaignId) === val);
            if (selected?.createdAt) {
              const createdDate = selected.createdAt.slice(0, 10);
              if (dateFrom < createdDate) {
                setDateFrom(createdDate);
              }
            }
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm min-w-[240px]"
        >
          <option value="">Select your campaign...</option>
          {(localCampaignsQuery.data || []).map((c) => (
            <option key={c.mgidCampaignId} value={c.mgidCampaignId}>
              {c.name} (#{c.mgidCampaignId})
            </option>
          ))}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
      </div>

      {!campaignId ? (
        <EmptyState title="Enter a Campaign ID" description="Provide a Campaign ID above to load daily statistics." />
      ) : isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState message={error instanceof AppApiError ? error.message : 'Failed to load statistics'} onRetry={() => refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="No statistics available" description="No daily rows returned for this campaign and date range." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Day</th>
                <th className="px-4 py-3 font-semibold">Impressions</th>
                <th className="px-4 py-3 font-semibold">Clicks</th>
                <th className="px-4 py-3 font-semibold">CTR</th>
                <th className="px-4 py-3 font-semibold">Spent</th>
                <th className="px-4 py-3 font-semibold">CPC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, idx) => {
                const spent = r.spent as { amount?: string; currency?: string } | undefined;
                const cpc = r.cpc as { amount?: string; currency?: string } | undefined;
                return (
                  <tr key={idx}>
                    <td className="px-4 py-3 font-medium">{String(r.day || '')}</td>
                    <td className="px-4 py-3">{String(r.impressions ?? 0)}</td>
                    <td className="px-4 py-3">{String(r.clicks ?? 0)}</td>
                    <td className="px-4 py-3">{String(r.ctr ?? 0)}%</td>
                    <td className="px-4 py-3">{spent?.amount ? `₹${spent.amount}` : '—'}</td>
                    <td className="px-4 py-3">{cpc?.amount ? `₹${cpc.amount}` : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
