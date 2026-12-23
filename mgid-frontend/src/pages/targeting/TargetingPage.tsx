import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dictionariesApi } from '../../api/dictionaries.api';
import { targetingApi } from '../../api/targeting.api';
import { campaignsApi } from '../../api/campaigns.api';
import { useAccount } from '../../context/AccountContext';
import { LoadingState } from '../../components/common/States';

export function TargetingPage() {
  const { selectedClientId } = useAccount();
  const [campaignId, setCampaignId] = useState('');
  const [resource, setResource] = useState<'sources' | 'widgets' | 'providers'>('sources');

  const countriesQuery = useQuery({ queryKey: ['dict-countries'], queryFn: dictionariesApi.getCountries });
  const browsersQuery = useQuery({ queryKey: ['dict-browsers'], queryFn: dictionariesApi.getBrowsers });
  const osQuery = useQuery({ queryKey: ['dict-os'], queryFn: dictionariesApi.getOperatingSystems });
  const macrosQuery = useQuery({
    queryKey: ['dict-macros', selectedClientId],
    queryFn: () => dictionariesApi.getTrackingMacros(selectedClientId),
    enabled: Boolean(selectedClientId)
  });

  const localCampaignsQuery = useQuery({
    queryKey: ['targeting-local-campaigns', selectedClientId],
    queryFn: () => campaignsApi.listLocal(selectedClientId),
    enabled: Boolean(selectedClientId)
  });

  const filtersQuery = useQuery({
    queryKey: ['targeting-filters', selectedClientId, campaignId, resource],
    queryFn: () => targetingApi.getFilters(resource, Number(campaignId), selectedClientId),
    enabled: Boolean(selectedClientId && campaignId)
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Targeting & Dictionaries</h1>
        <p className="text-sm text-slate-500">Inspect campaign source/widget/provider filters and MGID reference dictionaries</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Campaign Selective Bidding Filters</h2>
        <div className="flex flex-wrap gap-3">
          <select
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm min-w-[240px]"
          >
            <option value="">Select your campaign...</option>
            {(localCampaignsQuery.data || []).map((c) => (
              <option key={c.mgidCampaignId} value={c.mgidCampaignId}>
                {c.name} (#{c.mgidCampaignId})
              </option>
            ))}
          </select>
          <select
            value={resource}
            onChange={(e) => setResource(e.target.value as typeof resource)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="sources">Sources</option>
            <option value="widgets">Widgets</option>
            <option value="providers">Providers (Push)</option>
          </select>
        </div>

        {campaignId && (
          <div className="pt-2">
            {filtersQuery.isLoading ? (
              <LoadingState />
            ) : filtersQuery.data ? (
              <div className="text-sm">
                <p className="font-medium text-slate-700">
                  Filter Type: <span className="font-mono text-blue-600">{filtersQuery.data.filterType}</span> ({filtersQuery.data.data?.length || 0} entries)
                </p>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">Countries ({countriesQuery.data?.length ?? 0})</h3>
          <div className="max-h-48 overflow-y-auto text-xs text-slate-600 space-y-1">
            {(countriesQuery.data || []).slice(0, 50).map((c) => (
              <div key={c.id}>{c.id}: {c.name} ({c.iso})</div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">Browsers ({browsersQuery.data?.length ?? 0})</h3>
          <div className="max-h-48 overflow-y-auto text-xs text-slate-600 space-y-1">
            {(browsersQuery.data || []).map((b) => (
              <div key={b.id}>{b.id}: {b.name}</div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">Operating Systems ({osQuery.data?.length ?? 0})</h3>
          <div className="max-h-48 overflow-y-auto text-xs text-slate-600 space-y-1">
            {(osQuery.data || []).slice(0, 50).map((o) => (
              <div key={o.id}>{o.id}: {o.name} ({o.deviceType})</div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">Tracking Macros ({macrosQuery.data?.length ?? 0})</h3>
          <div className="max-h-48 overflow-y-auto text-xs font-mono text-slate-600 space-y-1">
            {(macrosQuery.data || []).map((m) => (
              <div key={m}>{m}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
