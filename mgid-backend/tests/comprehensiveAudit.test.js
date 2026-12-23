import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Campaign } from '../src/models/Campaign.js';
import { Teaser } from '../src/models/Teaser.js';
import { MgidCampaignService } from '../src/services/mgid/mgidCampaignService.js';
import { MgidTeaserService } from '../src/services/mgid/mgidTeaserService.js';
import { parseRetryAfterMs, normalizeMgidError } from '../src/services/mgid/mgidApiClient.js';
import { uploadMediaSchema } from '../src/validators/teaserValidators.js';
import { listTargetsQuerySchema, createTargetSchema } from '../src/validators/conversionValidators.js';
import { targetingListQuerySchema } from '../src/validators/targetingValidators.js';
import { customReportQuerySchema } from '../src/validators/reportingValidators.js';
import { languagesQuerySchema } from '../src/validators/commonValidators.js';
import { redactSensitive } from '../src/utils/logger.js';

describe('Comprehensive Audit Regression Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces campaign ownership before remote update, delete, and status change', async () => {
    const mockClient = { patch: vi.fn(), delete: vi.fn() };
    vi.spyOn(Campaign, 'findOne').mockResolvedValue(null);

    const service = new MgidCampaignService(mockClient);

    await expect(
      service.updateCampaign({
        userId: 'user-a',
        mgidAccountId: 'acc-a',
        clientId: 123,
        campaignId: 999,
        token: 'tok',
        payload: { name: 'Hijack' }
      })
    ).rejects.toMatchObject({ statusCode: 404, code: 'CAMPAIGN_NOT_FOUND' });

    await expect(
      service.deleteCampaign({
        userId: 'user-a',
        mgidAccountId: 'acc-a',
        clientId: 123,
        campaignId: 999,
        token: 'tok'
      })
    ).rejects.toMatchObject({ statusCode: 404, code: 'CAMPAIGN_NOT_FOUND' });

    await expect(
      service.changeCampaignStatus({
        userId: 'user-a',
        mgidAccountId: 'acc-a',
        clientId: 123,
        campaignId: 999,
        token: 'tok',
        status: 'paused'
      })
    ).rejects.toMatchObject({ statusCode: 404, code: 'CAMPAIGN_NOT_FOUND' });

    expect(mockClient.patch).not.toHaveBeenCalled();
    expect(mockClient.delete).not.toHaveBeenCalled();
  });

  it('enforces teaser ownership before remote update, delete, and status change', async () => {
    const mockClient = { patch: vi.fn(), delete: vi.fn() };
    vi.spyOn(Teaser, 'findOne').mockResolvedValue(null);

    const service = new MgidTeaserService(mockClient);

    await expect(
      service.updateTeaser({
        userId: 'user-a',
        mgidAccountId: 'acc-a',
        clientId: 123,
        teaserId: 555,
        token: 'tok',
        priceOfClick: 0.5
      })
    ).rejects.toMatchObject({ statusCode: 404, code: 'TEASER_NOT_FOUND' });

    await expect(
      service.deleteTeaser({
        userId: 'user-a',
        mgidAccountId: 'acc-a',
        clientId: 123,
        teaserId: 555,
        token: 'tok'
      })
    ).rejects.toMatchObject({ statusCode: 404, code: 'TEASER_NOT_FOUND' });

    await expect(
      service.changeTeaserStatus({
        userId: 'user-a',
        mgidAccountId: 'acc-a',
        clientId: 123,
        teaserId: 555,
        token: 'tok',
        status: 'paused'
      })
    ).rejects.toMatchObject({ statusCode: 404, code: 'TEASER_NOT_FOUND' });

    expect(mockClient.patch).not.toHaveBeenCalled();
    expect(mockClient.delete).not.toHaveBeenCalled();
  });

  it('rejects unsupported media URL schemes and embedded credentials', () => {
    expect(() => uploadMediaSchema.parse({ url: 'ftp://example.com/img.png' })).toThrow();
    expect(() => uploadMediaSchema.parse({ url: 'https://user:pass@example.com/img.png' })).toThrow();
    expect(uploadMediaSchema.parse({ url: 'https://cdn.example.com/img.png' }).url).toBe(
      'https://cdn.example.com/img.png'
    );
  });

  it('validates conversion target creation and list queries', () => {
    expect(
      createTargetSchema.parse({
        type: 'url',
        name: 'Thank You',
        description: null,
        categoryId: 1,
        conditions: [{ type: 'contain', value: '/thank-you' }]
      }).type
    ).toBe('url');

    expect(
      listTargetsQuerySchema.parse({ clientId: '123', limit: '10', filters: { types: ['url'] } }).limit
    ).toBe(10);
  });

  it('validates targeting list queries, reporting date ordering, and dictionary lang', () => {
    expect(targetingListQuerySchema.parse({ clientId: '123', limit: '20' }).limit).toBe(20);
    expect(languagesQuerySchema.parse({ lang: 'en' }).lang).toBe('en');
    expect(() => languagesQuerySchema.parse({ lang: 'x' })).toThrow();

    expect(() =>
      customReportQuerySchema.parse({
        metrics: 'clicks',
        dimensions: 'day',
        filters: {
          dateRange: {
            dateFrom: '2026-01-10T00:00:00Z',
            dateTo: '2026-01-01T00:00:00Z'
          }
        }
      })
    ).toThrow(/dateFrom must be a valid date <= dateTo/);
  });

  it('parses both numeric and HTTP-date Retry-After headers', () => {
    expect(parseRetryAfterMs('5')).toBe(5000);
    const futureDate = new Date(Date.now() + 4000).toUTCString();
    const parsedMs = parseRetryAfterMs(futureDate);
    expect(parsedMs).toBeGreaterThan(0);
    expect(parsedMs).toBeLessThanOrEqual(5000);
  });

  it('sanitizes MGID upstream errors and redacts sensitive fields', () => {
    const err = normalizeMgidError({
      response: {
        status: 400,
        data: {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid',
            details: { authorization: 'Bearer secret', token: 'abc', field: 'name' }
          }
        }
      }
    });
    expect(err.message).toBe('Invalid request parameters sent to MGID API');
    expect(err.details).toEqual({});

    const redacted = redactSensitive({ password: '123', nested: { apiToken: 'xyz' } });
    expect(redacted.password).toBe('[REDACTED]');
    expect(redacted.nested.apiToken).toBe('[REDACTED]');
  });
});
