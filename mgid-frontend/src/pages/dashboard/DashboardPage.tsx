import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Megaphone, Layers, MousePointerClick, Eye, DollarSign, Link2 } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useAccount } from '../../context/AccountContext';
import { campaignsApi } from '../../api/campaigns.api';
import { teasersApi } from '../../api/teasers.api';
import { reportingApi } from '../../api/reporting.api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, EmptyState } from '../../components/common/States';
import { toLocalIsoStart, toLocalIsoEnd } from '../../utils/dateRange';

export function DashboardPage() {
  const { selectedClientId, accounts } = useAccount();
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  const [dateFrom, setDateFrom] = useState(weekAgo);
  const [dateTo, setDateTo] = useState(today);

  const localCampaignsQuery = useQuery({
    queryKey: ['dashboard-local-campaigns', selectedClientId],
    queryFn: () => campaignsApi.listLocal(selectedClientId),
    enabled: Boolean(selectedClientId)
  });

  const localTeasersQuery = useQuery({
    queryKey: ['dashboard-local-teasers', selectedClientId],
    queryFn: () => teasersApi.listLocal(selectedClientId),
    enabled: Boolean(selectedClientId)
  });

  const campaigns = localCampaignsQuery.data || [];
  const teasers = localTeasersQuery.data || [];
  const managedCampaignIds = campaigns.map((c) => c.mgidCampaignId);

  const reportQuery = useQuery({
    queryKey: ['dashboard-report', selectedClientId, dateFrom, dateTo, managedCampaignIds],
    queryFn: () =>
      reportingApi.getCustomReport({
        clientId: selectedClientId,
        metrics: ['impressions', 'clicks', 'spent', 'ctr'],
        dimensions: ['day'],
        filters: {
          dateRange: {
            dateFrom: toLocalIsoStart(dateFrom),
            dateTo: toLocalIsoEnd(dateTo)
          },
          campaigns: managedCampaignIds
        }
      }),
    enabled: Boolean(selectedClientId && managedCampaignIds.length > 0)
  });

  if (accounts.length === 0) {
    return (
      <EmptyState
        title="Connect your MGID Account"
        description="Save your MGID Client ID and API Token to view live campaigns, teasers, and performance analytics."
        action={
          <Link
            to="/account"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
          >
            <Link2 className="w-4 h-4" /> Connect MGID Account
          </Link>
        }
      />
    );
  }

  const totalCampaigns = campaigns.length;
  const activeCampaigns = campaigns.filter((c) => c.status === 'active').length;
  const pausedCampaigns = campaigns.filter((c) => c.status === 'paused').length;
  const totalTeasers = teasers.length;

  const totals = managedCampaignIds.length > 0 ? (reportQuery.data?.totals as Record<string, unknown> | null) : null;
  const spentObj = totals?.spent as { amount?: string; currency?: string } | undefined;

  const chartData =
    managedCampaignIds.length > 0
      ? (reportQuery.data?.data || []).map((row) => ({
          day: String(row.day || ''),
          impressions: Number(row.impressions || 0),
          clicks: Number(row.clicks || 0),
          spent: Number((row.spent as { amount?: string } | undefined)?.amount || 0),
          ctr: Number(row.ctr || 0)
        }))
      : [];

  const cards = [
    { label: 'AdBliss Campaigns', value: totalCampaigns, icon: Megaphone, color: 'text-blue-600 bg-blue-50' },
    { label: 'Active Campaigns', value: activeCampaigns, icon: Layers, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Paused Campaigns', value: pausedCampaigns, icon: Layers, color: 'text-amber-600 bg-amber-50' },
    { label: 'AdBliss Teasers', value: totalTeasers, icon: Layers, color: 'text-cyan-600 bg-cyan-50' },
    { label: 'Impressions', value: totals?.impressions ?? (managedCampaignIds.length === 0 ? 0 : '—'), icon: Eye, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Clicks', value: totals?.clicks ?? (managedCampaignIds.length === 0 ? 0 : '—'), icon: MousePointerClick, color: 'text-violet-600 bg-violet-50' },
    {
      label: 'Spend',
      value: spentObj?.amount ? `₹${spentObj.amount}` : managedCampaignIds.length === 0 ? '₹0' : '—',
      icon: DollarSign,
      color: 'text-rose-600 bg-rose-50'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">AdBliss Dashboard</h1>
          <p className="text-sm text-slate-500">
            Showing campaigns, teasers, and performance managed through AdBliss for Client #{selectedClientId}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-1.5">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="text-sm text-slate-700 focus:outline-none"
          />
          <span className="text-slate-400 text-xs">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="text-sm text-slate-700 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{card.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{String(card.value)}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Clicks Over Time (AdBliss Campaigns)</h2>
          {reportQuery.isLoading ? (
            <LoadingState />
          ) : chartData.length === 0 ? (
            <EmptyState title="No performance data" description="No statistics returned for your AdBliss-managed campaigns in this date range." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="clicks" stroke="#2563eb" fill="#dbeafe" name="Clicks" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">AdBliss-Managed Campaigns</h2>
            <Link to="/campaigns/new" className="text-xs font-medium text-blue-600 hover:underline">
              + Create Campaign
            </Link>
          </div>
          {localCampaignsQuery.isLoading ? (
            <LoadingState />
          ) : campaigns.length === 0 ? (
            <EmptyState title="No AdBliss campaigns yet" description="Create your first MGID campaign through AdBliss to see it here." />
          ) : (
            <div className="divide-y divide-slate-100">
              {campaigns.slice(0, 5).map((c) => (
                <div key={c._id} className="py-3 flex items-center justify-between">
                  <div>
                    <Link to={`/campaigns/${c.mgidCampaignId}`} className="text-sm font-medium text-slate-900 hover:text-blue-600">
                      {c.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      MGID ID: {c.mgidCampaignId} • {c.type}
                    </p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
