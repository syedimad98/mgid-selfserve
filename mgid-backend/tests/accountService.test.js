import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { MgidAccount } from '../src/models/MgidAccount.js';
import { MgidAccountService } from '../src/services/mgid/mgidAccountService.js';
import { ApiError } from '../src/utils/ApiError.js';
import { encryptSecret } from '../src/utils/crypto.js';

describe('MgidAccountService & Test-Connection', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('encrypts API token on save and never returns raw token', async () => {
    const rawToken = 'mgid_super_secret_token_abc';
    vi.spyOn(MgidAccount, 'findOneAndUpdate').mockImplementation(async (_q, update) => ({
      _id: 'acc1',
      userId: 'u1',
      clientId: 123456,
      encryptedApiToken: update.encryptedApiToken,
      connectionStatus: 'unknown',
      lastConnectionCheck: null,
      lastConnectionError: null
    }));

    const service = new MgidAccountService();
    const saved = await service.saveCredentials('u1', { clientId: 123456, apiToken: rawToken });

    expect(saved.clientId).toBe(123456);
    expect(saved.encryptedApiToken).toBeUndefined();
    expect(JSON.stringify(saved)).not.toContain(rawToken);
  });

  it('auto-selects single account, requires clientId for multiple, and isolates ownership', async () => {
    const enc = encryptSecret('tok-1');
    const service = new MgidAccountService();

    // Single account -> auto-selected
    vi.spyOn(MgidAccount, 'find').mockReturnValue({
      select: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([{ clientId: 111, encryptedApiToken: enc }])
      })
    });
    const single = await service.getAccountWithToken('u1');
    expect(single.clientId).toBe(111);
    expect(single.token).toBe('tok-1');

    // Multiple accounts -> requires clientId
    vi.spyOn(MgidAccount, 'find').mockReturnValue({
      select: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([
          { clientId: 111, encryptedApiToken: enc },
          { clientId: 222, encryptedApiToken: enc }
        ])
      })
    });
    await expect(service.getAccountWithToken('u1')).rejects.toMatchObject({
      statusCode: 400,
      code: 'CLIENT_ID_REQUIRED'
    });

    // Another user's account -> 404
    vi.spyOn(MgidAccount, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(null)
    });
    await expect(service.getAccountWithToken('u1', 999)).rejects.toMatchObject({
      statusCode: 404,
      code: 'MGID_ACCOUNT_NOT_FOUND'
    });
  });

  it('updates connectionStatus and lastConnectionCheck on successful connectivity', async () => {
    const enc = encryptSecret('tok-1');
    const saveMock = vi.fn().mockResolvedValue(true);
    vi.spyOn(MgidAccount, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: 'acc1',
        userId: 'u1',
        clientId: 123456,
        encryptedApiToken: enc,
        connectionStatus: 'unknown',
        save: saveMock
      })
    });

    const mockClient = {
      get: vi.fn().mockResolvedValue({ data: [{ id: 1, name: 'Camp' }], meta: { total: 1 } })
    };

    const service = new MgidAccountService(mockClient);
    const res = await service.testConnection('u1', 123456);

    expect(mockClient.get).toHaveBeenCalledWith('/v2/ads/account/123456/campaigns', {
      token: 'tok-1',
      params: { limit: 1, offset: 0, filters: { fields: ['name'] } }
    });
    expect(res.connected).toBe(true);
    expect(res.account.connectionStatus).toBe('connected');
    expect(res.account.lastConnectionCheck).toBeInstanceOf(Date);
    expect(saveMock).toHaveBeenCalled();
  });

  it('records safe connection error without storing sensitive upstream messages, and does not mask original error if DB save fails', async () => {
    const enc = encryptSecret('tok-1');
    const accountDoc = {
      _id: 'acc1',
      userId: 'u1',
      clientId: 123456,
      encryptedApiToken: enc,
      save: vi.fn().mockRejectedValue(new Error('DB write failed'))
    };
    vi.spyOn(MgidAccount, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(accountDoc)
    });

    const apiErr = new ApiError(401, 'MGID API authentication failed', 'UNAUTHORIZED');
    const mockClient = { get: vi.fn().mockRejectedValue(apiErr) };

    const service = new MgidAccountService(mockClient);
    await expect(service.testConnection('u1', 123456)).rejects.toMatchObject({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: 'MGID API authentication failed'
    });
    expect(accountDoc.lastConnectionError).toBe('UNAUTHORIZED (401)');
  });

  it('accepts clientId from body only on POST /api/accounts/test-connection', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      email: 'u@example.com',
      role: 'user'
    });
    const token = jwt.sign({ sub: '507f1f77bcf86cd799439011', role: 'user' }, env.JWT_SECRET);

    const res = await request(app)
      .post('/api/accounts/test-connection?clientId=123456')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });
});
