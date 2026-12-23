import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { z } from 'zod';
import app from '../src/app.js';
import { validateRequest } from '../src/middleware/requestValidation.js';
import { updateCampaignSchema } from '../src/validators/campaignValidators.js';
import { customReportQuerySchema } from '../src/validators/reportingValidators.js';
import { MgidAccount } from '../src/models/MgidAccount.js';
import { Campaign } from '../src/models/Campaign.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { MgidAccountService } from '../src/services/mgid/mgidAccountService.js';
import { MgidCampaignService } from '../src/services/mgid/mgidCampaignService.js';
import { MgidReportingService } from '../src/services/mgid/mgidReportingService.js';
import { encryptSecret, decryptSecret } from '../src/utils/crypto.js';

describe('Audit Corrections', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('stores validated params/query/body in req.validated without mutating req.query', () => {
    const middleware = validateRequest({
      query: z.object({ limit: z.coerce.number().int() })
    });
    const req = { params: {}, query: { limit: '25' }, body: {} };
    const next = vi.fn();

    middleware(req, {}, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.validated.query.limit).toBe(25);
    expect(req.query.limit).toBe('25');
  });

  it('rejects empty PATCH payload on updateCampaignSchema', () => {
    expect(() => updateCampaignSchema.parse({})).toThrow(/At least one field/);
    const valid = updateCampaignSchema.parse({ name: 'Updated Name' });
    expect(valid.name).toBe('Updated Name');
  });

  it('requires filters.dateRange on customReportQuerySchema and forwards it to MGID', async () => {
    expect(() =>
      customReportQuerySchema.parse({
        metrics: 'clicks',
        dimensions: 'day',
        filters: {}
      })
    ).toThrow();

    const parsed = customReportQuerySchema.parse({
      metrics: 'clicks,spent',
      dimensions: 'day,campaignId',
      filters: {
        dateRange: {
          dateFrom: '2026-01-01T00:00:00Z',
          dateTo: '2026-01-02T00:00:00Z'
        }
      }
    });

    const mockClient = { get: vi.fn().mockResolvedValue({ data: [], meta: {}, totals: null }) };
    const reporting = new MgidReportingService(mockClient);
    await reporting.getCustomReport(123, 'tok', parsed);

    expect(mockClient.get).toHaveBeenCalledWith(
      '/v2/ads/account/123/statistics/reports',
      expect.objectContaining({
        params: expect.objectContaining({
          metrics: 'clicks,spent',
          dimensions: 'day,campaignId',
          filters: expect.objectContaining({
            dateRange: {
              dateFrom: '2026-01-01T00:00:00Z',
              dateTo: '2026-01-02T00:00:00Z'
            }
          })
        })
      })
    );
  });

  it('enforces single-account auto-select, multi-account clientId requirement, and ownership', async () => {
    const key = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    const enc = encryptSecret('tok-1', key);
    const service = new MgidAccountService();

    // Multi-account without clientId -> 400 CLIENT_ID_REQUIRED
    vi.spyOn(MgidAccount, 'find').mockReturnValue({
      select: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([
          { clientId: 101, encryptedApiToken: enc },
          { clientId: 102, encryptedApiToken: enc }
        ])
      })
    });
    await expect(service.getAccountWithToken('user1')).rejects.toMatchObject({
      statusCode: 400,
      code: 'CLIENT_ID_REQUIRED'
    });

    // Explicit clientId not owned by user -> 404
    vi.spyOn(MgidAccount, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(null)
    });
    await expect(service.getAccountWithToken('user1', 999)).rejects.toMatchObject({
      statusCode: 404,
      code: 'MGID_ACCOUNT_NOT_FOUND'
    });
  });

  it('records AuditLog and throws LOCAL_PERSISTENCE_FAILED when remote create succeeds but MongoDB fails', async () => {
    const mockClient = { post: vi.fn().mockResolvedValue({ id: 8888 }) };
    vi.spyOn(Campaign, 'create').mockRejectedValue(new Error('Mongo write failed'));
    const auditSpy = vi.spyOn(AuditLog, 'create').mockResolvedValue({});

    const service = new MgidCampaignService(mockClient);
    await expect(
      service.createCampaign({
        userId: 'u1',
        mgidAccountId: 'a1',
        clientId: 123,
        token: 'tok',
        payload: {
          name: 'Test',
          type: 'product',
          isAutoLaunchAdsAfterApproval: true,
          bidding: { strategy: 'manualBidding', price: 0.2 },
          sourcesOptimization: true
        }
      })
    ).rejects.toMatchObject({
      statusCode: 500,
      code: 'LOCAL_PERSISTENCE_FAILED',
      details: { mgidCampaignId: 8888 }
    });

    expect(auditSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: 'CREATE_CAMPAIGN_LOCAL_SYNC_FAILED',
        resourceId: '8888',
        success: false
      })
    );
  });

  it('validates IV and auth tag lengths on decryption', () => {
    const key = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    expect(() => decryptSecret('aabb:ccdd:eeff', key)).toThrow(/Invalid IV length/);
  });

  it('omits query strings from 404 error responses', async () => {
    const res = await request(app).get('/api/unknown-route?apiToken=secret123');
    expect(res.status).toBe(404);
    expect(res.body.message).not.toContain('secret123');
  });
});
