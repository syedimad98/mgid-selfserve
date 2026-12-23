import { describe, it, expect, vi } from 'vitest';
import { MgidApiClient, normalizeMgidError, serializeMgidParams } from '../src/services/mgid/mgidApiClient.js';
import { logger } from '../src/utils/logger.js';

describe('MgidApiClient', () => {
  it('serializes deepObject filters and arrays in MGID bracket notation', () => {
    const qs = serializeMgidParams({
      limit: 20,
      filters: { fields: ['name', 'status'], statuses: ['active'] }
    });
    expect(qs).toContain('limit=20');
    expect(qs).toContain('filters%5Bfields%5D[]=name');
    expect(qs).toContain('filters%5Bfields%5D[]=status');
    expect(qs).toContain('filters%5Bstatuses%5D[]=active');
  });

  it('injects Bearer token on authenticated requests', async () => {
    const mockHttp = {
      request: vi.fn().mockResolvedValue({ data: { data: [] } })
    };
    const client = new MgidApiClient({ httpClient: mockHttp, maxRetries: 0 });
    await client.get('/v2/ads/account/123/campaigns', { token: 'test-token-123' });

    expect(mockHttp.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        url: '/v2/ads/account/123/campaigns',
        headers: { Authorization: 'Bearer test-token-123' }
      })
    );
  });

  it('retries GET requests on 429 respecting Retry-After', async () => {
    const mockHttp = {
      request: vi
        .fn()
        .mockRejectedValueOnce({
          response: {
            status: 429,
            headers: { 'retry-after': '0' },
            data: { error: { code: 'TOO_MANY_REQUESTS', message: 'Rate limited' } }
          }
        })
        .mockResolvedValueOnce({ data: { data: [{ id: 1 }] } })
    };

    const client = new MgidApiClient({ httpClient: mockHttp, maxRetries: 1 });
    const res = await client.get('/v2/ads/account/123/statistics/reports', { token: 'tok' });
    expect(res).toEqual({ data: [{ id: 1 }] });
    expect(mockHttp.request).toHaveBeenCalledTimes(2);
  });

  it('does NOT retry non-idempotent POST requests on 503', async () => {
    const mockHttp = {
      request: vi.fn().mockRejectedValue({
        response: {
          status: 503,
          headers: {},
          data: { error: { code: 'SERVICE_UNAVAILABLE', message: 'Unavailable' } }
        }
      })
    };

    const client = new MgidApiClient({ httpClient: mockHttp, maxRetries: 2 });
    await expect(
      client.post('/v2/ads/account/123/campaigns', { token: 'tok', data: { name: 'Test' } })
    ).rejects.toMatchObject({ statusCode: 503, code: 'SERVICE_UNAVAILABLE' });
    expect(mockHttp.request).toHaveBeenCalledTimes(1);
  });

  it('logs 422 validation details for diagnosis while keeping public ApiError sanitized', () => {
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const err = normalizeMgidError({
      response: {
        status: 422,
        data: {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: { 'bidding.price': ['Value must be >= 0.1'] }
          }
        }
      }
    });

    expect(warnSpy).toHaveBeenCalledWith('MGID 422 validation diagnostic', {
      code: 'VALIDATION_ERROR',
      upstreamMessage: 'Validation failed',
      upstreamDetails: { 'bidding.price': ['Value must be >= 0.1'] }
    });
    expect(err.statusCode).toBe(422);
    expect(err.message).toBe('MGID validation failed');
    expect(err.details).toEqual({});
    warnSpy.mockRestore();
  });
});
