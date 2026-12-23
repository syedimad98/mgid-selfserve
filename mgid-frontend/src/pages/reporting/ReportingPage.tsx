import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { reportingApi } from '../../api/reporting.api';
import { campaignsApi } from '../../api/campaigns.api';
import { useAccount } from '../../context/AccountContext';
import { AppApiError } from '../../api/client';
import { LoadingState, EmptyState, ErrorState } from '../../components/common/States';
import { toLocalIsoStart, toLocalIsoEnd } from '../../utils/dateRange';
import { getCachedStats, setCachedStats } from '../../utils/statsCache';

export function ReportingPage() {
  const { selectedClientId } = useAccount();
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  const [dateFrom, setDateFrom] = useState(weekAgo);
  const [dateTo, setDateTo] = useState(today);
  const [dimension, setDimension] = useState('day');

  const localCampaignsQuery = useQuery({
    queryKey: ['reporting-local-campaigns', selectedClientId],
    queryFn: () => campaignsApi.listLocal(selectedClientId),
    enabled: Boolean(selectedClientId)
  });

  const managedCampaignIds = (localCampaignsQuery.data || []).map((c) => c.mgidCampaignId);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['custom-report', selectedClientId, dateFrom, dateTo, dimension, managedCampaignIds],
    queryFn: async () => {
      const cacheKey = `report_${selectedClientId}_${dimension}_${dateFrom}_${dateTo}_${managedCampaignIds.join(',')}`;
      const cached = getCachedStats<Awaited<ReturnType<typeof reportingApi.getCustomReport>>>(cacheKey);
      if (cached) return cached;

      const fresh = await reportingApi.getCustomReport({
        clientId: selectedClientId,
        metrics: ['impressions', 'clicks', 'spent', 'cpc', 'cpm', 'ctr', 'conversions', 'revenue', 'profit', 'roas'],
        dimensions: [dimension],
        filters: {
          dateRange: {
            dateFrom: toLocalIsoStart(dateFrom),
            dateTo: toLocalIsoEnd(dateTo)
          },
          campaigns: managedCampaignIds
        }
      });
      setCachedStats(cacheKey, fresh);
      return fresh;
    },
    staleTime: 15 * 60 * 1000,
    enabled: Boolean(selectedClientId && managedCampaignIds.length > 0)
  });

  const rows = data?.data || [];

  const exportCsv = () => {
    if (rows.length === 0) return;
    const headers = [dimension, 'impressions', 'clicks', 'spent', 'cpc', 'cpm', 'ctr', 'conversions', 'revenue', 'profit', 'roas'];
    const csvRows = [
      headers.join(','),
      ...rows.map((r) =>
        headers
          .map((h) => {
            const val = r[h];
            if (val && typeof val === 'object' && 'amount' in val) {
              return `"${(val as { amount: string }).amount}"`;
            }
            return `"${val ?? ''}"`;
          })
          .join(',')
      )
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mgid-report-${dateFrom}-to-${dateTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Custom Reporting</h1>
          <p className="text-sm text-slate-500">Analyze MGID performance across dimensions and metrics</p>
        </div>
        <button
          onClick={exportCsv}
          disabled={rows.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        <span className="text-slate-400 text-xs">to</span>
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        <select value={dimension} onChange={(e) => setDimension(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
          <option value="day">By Day</option>
          <option value="campaignId">By Campaign</option>
          <option value="teaserId">By Teaser</option>
          <option value="country">By Country</option>
          <option value="deviceType">By Device Type</option>
          <option value="os">By OS</option>
          <option value="browser">By Browser</option>
        </select>
      </div>

      {isLoading ? (
        <LoadingState message="Generating report..." />
      ) : isError ? (
        <ErrorState message={error instanceof AppApiError ? error.message : 'Failed to load report'} onRetry={() => refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="No reporting data" description="No data returned for the selected date range." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">{dimension}</th>
                <th className="px-4 py-3 font-semibold">Impressions</th>
                <th className="px-4 py-3 font-semibold">Clicks</th>
                <th className="px-4 py-3 font-semibold">CTR</th>
                <th className="px-4 py-3 font-semibold">Spent</th>
                <th className="px-4 py-3 font-semibold">CPC</th>
                <th className="px-4 py-3 font-semibold">Conversions</th>
                <th className="px-4 py-3 font-semibold">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, i) => {
                const spent = r.spent as { amount?: string; currency?: string } | undefined;
                const cpc = r.cpc as { amount?: string; currency?: string } | undefined;
                return (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{String(r[dimension] ?? '—')}</td>
                    <td className="px-4 py-3">{String(r.impressions ?? 0)}</td>
                    <td className="px-4 py-3">{String(r.clicks ?? 0)}</td>
                    <td className="px-4 py-3">{String(r.ctr ?? 0)}%</td>
                    <td className="px-4 py-3">{spent?.amount ? `₹${spent.amount}` : '—'}</td>
                    <td className="px-4 py-3">{cpc?.amount ? `₹${cpc.amount}` : '—'}</td>
                    <td className="px-4 py-3">{String(r.conversions ?? 0)}</td>
                    <td className="px-4 py-3">{String(r.roas ?? 0)}</td>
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
