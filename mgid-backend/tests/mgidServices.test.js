import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Campaign } from '../src/models/Campaign.js';
import { Teaser } from '../src/models/Teaser.js';
import { Target } from '../src/models/Target.js';
import { MgidCampaignService } from '../src/services/mgid/mgidCampaignService.js';
import { MgidTeaserService } from '../src/services/mgid/mgidTeaserService.js';
import { MgidTargetingService } from '../src/services/mgid/mgidTargetingService.js';
import { MgidConversionService } from '../src/services/mgid/mgidConversionService.js';
import { MgidReportingService } from '../src/services/mgid/mgidReportingService.js';

describe('MGID Services (mocked HTTP & models)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates campaign on MGID and stores local sync record', async () => {
    const mockClient = {
      post: vi.fn().mockResolvedValue({ id: 9001 })
    };
    const createSpy = vi.spyOn(Campaign, 'create').mockResolvedValue({
      mgidCampaignId: 9001,
      name: 'Test',
      type: 'product'
    });

    const service = new MgidCampaignService(mockClient);
    const res = await service.createCampaign({
      userId: 'user1',
      mgidAccountId: 'acc1',
      clientId: 123,
      token: 'tok',
      payload: {
        name: 'Test',
        type: 'product',
        isAutoLaunchAdsAfterApproval: true,
        bidding: { strategy: 'manualBidding', price: 0.1 },
        sourcesOptimization: true
      }
    });

    expect(mockClient.post).toHaveBeenCalledWith('/v2/ads/account/123/campaigns', expect.any(Object));
    expect(createSpy).toHaveBeenCalled();
    expect(res.mgid.id).toBe(9001);
  });

  it('executes full teaser/media workflow: verify campaign -> upload media -> create teaser', async () => {
    const mockClient = {
      get: vi.fn().mockResolvedValue({ id: 9001 }),
      post: vi.fn().mockResolvedValue({ id: 5555 })
    };
    const mockMediaService = {
      uploadMedia: vi.fn().mockResolvedValue({ id: 777, link: 'https://cdn.mgid.com/img.jpg', type: 'static-image' })
    };
    vi.spyOn(Teaser, 'create').mockResolvedValue({ mgidTeaserId: 5555, mediaId: 777 });

    const service = new MgidTeaserService(mockClient, mockMediaService);
    const res = await service.createTeaser({
      userId: 'user1',
      mgidAccountId: 'acc1',
      clientId: 123,
      token: 'tok',
      payload: {
        campaignId: 9001,
        url: 'https://example.com',
        title: 'Great Offer',
        mediaUrl: 'https://example.com/image.jpg'
      }
    });

    expect(mockClient.get).toHaveBeenCalledWith('/v2/ads/account/123/campaigns/9001', { token: 'tok' });
    expect(mockMediaService.uploadMedia).toHaveBeenCalledWith(123, 'tok', 'https://example.com/image.jpg');
    expect(mockClient.post).toHaveBeenCalledWith(
      '/v2/ads/account/123/teasers',
      expect.objectContaining({
        data: expect.objectContaining({ mediaId: 777, campaignId: 9001 })
      })
    );
    expect(res.mgid.id).toBe(5555);
  });

  it('calls targeting, conversion, and reporting endpoints with exact OpenAPI paths', async () => {
    const mockClient = {
      get: vi.fn().mockResolvedValue({ data: [], meta: { total: 0, limit: 20 } }),
      post: vi.fn().mockResolvedValue({ id: 321 }),
      put: vi.fn().mockResolvedValue(undefined)
    };

    const targeting = new MgidTargetingService(mockClient);
    await targeting.replaceSourcesFilter(123, 9001, 'tok', { filterType: 'except', data: [{ sourceId: 10 }] });
    expect(mockClient.put).toHaveBeenCalledWith(
      '/v2/ads/account/123/campaigns/9001/sources/filters',
      expect.any(Object)
    );

    vi.spyOn(Target, 'create').mockResolvedValue({ mgidTargetId: 321 });
    const conversion = new MgidConversionService(mockClient);
    await conversion.createTarget({
      userId: 'u1',
      mgidAccountId: 'a1',
      clientId: 123,
      token: 'tok',
      payload: { type: 'event', name: 'Purchase', description: null, categoryId: 5, eventName: 'purchase' }
    });
    expect(mockClient.post).toHaveBeenCalledWith('/v2/ads/account/123/targets', expect.any(Object));

    const reporting = new MgidReportingService(mockClient);
    await reporting.getCustomReport(123, 'tok', {
      metrics: ['clicks', 'spent'],
      dimensions: ['day', 'campaignId']
    });
    expect(mockClient.get).toHaveBeenCalledWith(
      '/v2/ads/account/123/statistics/reports',
      expect.objectContaining({
        params: expect.objectContaining({
          metrics: 'clicks,spent',
          dimensions: 'day,campaignId'
        })
      })
    );
  });
});
