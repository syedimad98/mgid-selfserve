import { describe, it, expect } from 'vitest';
import { createCampaignSchema } from '../src/validators/campaignValidators.js';

describe('Campaign validation', () => {
  const basePayload = {
    name: 'Summer Product Campaign',
    type: 'product',
    isAutoLaunchAdsAfterApproval: true,
    bidding: { strategy: 'manualBidding', price: 0.25 },
    sourcesOptimization: true
  };

  it('accepts a valid product campaign', () => {
    const parsed = createCampaignSchema.parse(basePayload);
    expect(parsed.type).toBe('product');
  });

  it('requires searchFeedProviderId for search_feed campaigns', () => {
    expect(() =>
      createCampaignSchema.parse({ ...basePayload, type: 'search_feed' })
    ).toThrow(/searchFeedProviderId/);

    const validSearchFeed = createCampaignSchema.parse({
      ...basePayload,
      type: 'search_feed',
      searchFeedProviderId: 1,
      keyword: 'shoes'
    });
    expect(validSearchFeed.searchFeedProviderId).toBe(1);
  });

  it('rejects splitDailyLimitEvenly for push campaigns', () => {
    expect(() =>
      createCampaignSchema.parse({
        ...basePayload,
        type: 'push',
        limits: { limitType: 'budget', dailyLimit: 50, splitDailyLimitEvenly: true }
      })
    ).toThrow(/splitDailyLimitEvenly/);
  });
});
