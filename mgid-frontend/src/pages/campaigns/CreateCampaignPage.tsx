import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { campaignsApi } from '../../api/campaigns.api';
import { dictionariesApi } from '../../api/dictionaries.api';
import { useAccount } from '../../context/AccountContext';
import { useToast } from '../../context/ToastContext';
import { AppApiError } from '../../api/client';

export function CreateCampaignPage() {
  const { selectedClientId } = useAccount();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [showName, setShowName] = useState('');
  const [type, setType] = useState<'product' | 'push' | 'content' | 'search_feed'>('product');
  const [isAutoLaunchAdsAfterApproval, setIsAutoLaunch] = useState(false);
  const [strategy, setStrategy] = useState<'manualBidding' | 'targetCpa' | 'maxConversions'>('manualBidding');
  const [price, setPrice] = useState('1.00');
  const [sourcesOptimization, setSourcesOptimization] = useState(true);
  const [limitType, setLimitType] = useState<'unlimited' | 'budget' | 'clicks'>('unlimited');
  const [dailyLimit, setDailyLimit] = useState('');
  const [overallLimit, setOverallLimit] = useState('');
  const [splitDailyLimitEvenly, setSplitDailyLimitEvenly] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [trackingLink, setTrackingLink] = useState('');
  const [searchFeedProviderId, setSearchFeedProviderId] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selectedCountries, setSelectedCountries] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const countriesQuery = useQuery({
    queryKey: ['dict-countries'],
    queryFn: dictionariesApi.getCountries
  });

  const searchProvidersQuery = useQuery({
    queryKey: ['dict-search-providers'],
    queryFn: dictionariesApi.getSearchFeedProviders,
    enabled: type === 'search_feed'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId) {
      showToast('Please connect an MGID account first', 'error');
      return;
    }

    const payload: Record<string, unknown> = {
      name: name.trim(),
      type,
      isAutoLaunchAdsAfterApproval,
      bidding: {
        strategy,
        price: Number(price)
      },
      sourcesOptimization
    };

    if (showName.trim()) payload.showName = showName.trim();
    if (trackingLink.trim()) payload.trackingLink = trackingLink.trim();

    if (type === 'search_feed') {
      if (searchFeedProviderId) payload.searchFeedProviderId = Number(searchFeedProviderId);
      if (keyword.trim()) payload.keyword = keyword.trim();
    }

    if (startDate || endDate) {
      payload.schedule = {
        ...(startDate ? { startDate: `${startDate}T00:00:00Z` } : {}),
        ...(endDate ? { endDate: `${endDate}T23:59:59Z` } : {})
      };
    }

    if (limitType === 'unlimited') {
      payload.limits = { limitType: 'unlimited' };
    } else if (limitType === 'budget') {
      payload.limits = {
        limitType: 'budget',
        ...(dailyLimit ? { dailyLimit: Number(dailyLimit) } : {}),
        ...(overallLimit ? { overallLimit: Number(overallLimit) } : {}),
        ...(type !== 'push' ? { splitDailyLimitEvenly } : {})
      };
    } else if (limitType === 'clicks') {
      payload.limits = {
        limitType: 'clicks',
        ...(dailyLimit ? { dailyLimit: Number(dailyLimit) } : {}),
        ...(overallLimit ? { overallLimit: Number(overallLimit) } : {}),
        ...(type !== 'push' ? { splitDailyLimitEvenly } : {})
      };
    }

    if (selectedCountries.length > 0) {
      payload.geoTargeting = { countries: selectedCountries };
    }

    setSubmitting(true);
    try {
      const res = await campaignsApi.create(payload, selectedClientId);
      showToast(`Campaign #${res.mgid.id} created successfully`, 'success');
      navigate(`/campaigns/${res.mgid.id}`);
    } catch (err) {
      showToast(err instanceof AppApiError ? err.message : 'Failed to create campaign', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <button
        onClick={() => navigate('/campaigns')}
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Campaigns
      </button>

      <div>
        <h1 className="text-xl font-bold text-slate-900">Create Campaign</h1>
        <p className="text-sm text-slate-500">Configure and launch a new MGID campaign</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Basic Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Campaign Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={200}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Summer Sale 2026"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Show Name (max 25 chars)</label>
              <input
                value={showName}
                onChange={(e) => setShowName(e.target.value)}
                maxLength={25}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Brand Display Name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Campaign Type *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as typeof type)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="product">Product</option>
                <option value="push">Push</option>
                <option value="content">Content</option>
                <option value="search_feed">Search Feed</option>
              </select>
            </div>
            <div className="flex items-center gap-6 pt-6">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isAutoLaunchAdsAfterApproval}
                  onChange={(e) => setIsAutoLaunch(e.target.checked)}
                />
                Auto-launch after approval
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={sourcesOptimization}
                  onChange={(e) => setSourcesOptimization(e.target.checked)}
                />
                Sources Optimization
              </label>
            </div>
          </div>

          {type === 'search_feed' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Search Feed Provider *</label>
                <select
                  required
                  value={searchFeedProviderId}
                  onChange={(e) => setSearchFeedProviderId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Select provider...</option>
                  {(searchProvidersQuery.data || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Keyword</label>
                <input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  maxLength={300}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="e.g. running shoes"
                />
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Bidding & Limits</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Bidding Strategy *</label>
              <select
                value={strategy}
                onChange={(e) => setStrategy(e.target.value as typeof strategy)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="manualBidding">Manual Bidding</option>
                <option value="targetCpa">Target CPA</option>
                <option value="maxConversions">Max Conversions</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CPC / Price (₹ INR) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Limit Type</label>
              <select
                value={limitType}
                onChange={(e) => setLimitType(e.target.value as typeof limitType)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="unlimited">Unlimited</option>
                <option value="budget">Budget</option>
                <option value="clicks">Clicks</option>
              </select>
            </div>
          </div>

          {limitType !== 'unlimited' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Daily Limit {limitType === 'budget' ? '(₹ INR)' : ''}
                </label>
                <input
                  type="number"
                  step={limitType === 'budget' ? '0.01' : '1'}
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Overall Limit {limitType === 'budget' ? '(₹ INR)' : ''}
                </label>
                <input
                  type="number"
                  step={limitType === 'budget' ? '0.01' : '1'}
                  value={overallLimit}
                  onChange={(e) => setOverallLimit(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {type !== 'push' && (
                <div className="flex items-center pt-6">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={splitDailyLimitEvenly}
                      onChange={(e) => setSplitDailyLimitEvenly(e.target.checked)}
                    />
                    Split daily limit evenly
                  </label>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Schedule & Tracking</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tracking Link Parameters</label>
            <input
              value={trackingLink}
              onChange={(e) => setTrackingLink(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              placeholder="utm_campaign=${CAMPAIGN_ID}&adclid=${CLICK_ID}"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Geo Targeting (Countries)</label>
            <select
              multiple
              value={selectedCountries.map(String)}
              onChange={(e) =>
                setSelectedCountries(Array.from(e.target.selectedOptions, (opt) => Number(opt.value)))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm h-32"
            >
              {(countriesQuery.data || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.iso})
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1">Hold Cmd/Ctrl to select multiple countries.</p>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/campaigns')}
            className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Creating...' : 'Create Campaign'}
          </button>
        </div>
      </form>
    </div>
  );
}
