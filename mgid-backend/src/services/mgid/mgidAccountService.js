import { MgidAccount } from '../../models/MgidAccount.js';
import { ApiError } from '../../utils/ApiError.js';
import { encryptSecret, decryptSecret } from '../../utils/crypto.js';
import { mgidApiClient } from './mgidApiClient.js';

export class MgidAccountService {
  constructor(client = mgidApiClient) {
    this.client = client;
  }

  /**
   * Save or update encrypted MGID account credentials for a user.
   */
  async saveCredentials(userId, { clientId, apiToken }) {
    const encryptedApiToken = encryptSecret(apiToken);
    const account = await MgidAccount.findOneAndUpdate(
      { userId, clientId },
      {
        userId,
        clientId,
        encryptedApiToken,
        connectionStatus: 'unknown',
        lastConnectionError: null
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return this.sanitizeAccount(account);
  }

  /**
   * Retrieve an account with its decrypted token for internal service use only.
   * - If clientId is provided, it must belong to userId.
   * - If clientId is omitted and user has exactly 1 account, select it automatically.
   * - If user has multiple accounts and clientId is omitted, throw 400 CLIENT_ID_REQUIRED.
   */
  async getAccountWithToken(userId, clientId) {
    let account;
    if (clientId !== undefined && clientId !== null && clientId !== '') {
      account = await MgidAccount.findOne({ userId, clientId: Number(clientId) }).select(
        '+encryptedApiToken'
      );
      if (!account) {
        throw new ApiError(404, 'MGID account credentials not found for this user', 'MGID_ACCOUNT_NOT_FOUND');
      }
    } else {
      const accounts = await MgidAccount.find({ userId }).select('+encryptedApiToken').limit(2);
      if (accounts.length === 0) {
        throw new ApiError(404, 'MGID account credentials not found', 'MGID_ACCOUNT_NOT_FOUND');
      }
      if (accounts.length > 1) {
        throw new ApiError(
          400,
          'Multiple MGID accounts found; please specify clientId',
          'CLIENT_ID_REQUIRED'
        );
      }
      account = accounts[0];
    }

    return {
      account,
      clientId: account.clientId,
      token: decryptSecret(account.encryptedApiToken)
    };
  }

  /**
   * Test connectivity using GET /v2/ads/account/{clientId}/campaigns.
   */
  async testConnection(userId, clientId) {
    const { account, token } = await this.getAccountWithToken(userId, clientId);
    try {
      const result = await this.client.get(`/v2/ads/account/${account.clientId}/campaigns`, {
        token,
        params: {
          limit: 1,
          offset: 0,
          filters: { fields: ['name'] }
        }
      });

      account.connectionStatus = 'connected';
      account.lastConnectionCheck = new Date();
      account.lastConnectionError = null;
      await account.save();

      return {
        connected: true,
        account: this.sanitizeAccount(account),
        sampleCampaignCount: result?.meta?.total ?? result?.data?.length ?? 0
      };
    } catch (err) {
      try {
        account.connectionStatus = 'error';
        account.lastConnectionCheck = new Date();
        account.lastConnectionError =
          err instanceof ApiError
            ? `${err.code} (${err.statusCode})`
            : 'MGID connection check failed';
        await account.save();
      } catch {
        // Do not mask the original MGID API error
      }
      throw err;
    }
  }

  /**
   * Get connection status for user's MGID account(s).
   */
  async getConnectionStatus(userId, clientId) {
    const query = clientId ? { userId, clientId: Number(clientId) } : { userId };
    const accounts = await MgidAccount.find(query).sort({ updatedAt: -1 });
    return accounts.map((acc) => this.sanitizeAccount(acc));
  }

  sanitizeAccount(account) {
    return {
      id: account._id,
      userId: account.userId,
      clientId: account.clientId,
      connectionStatus: account.connectionStatus,
      lastConnectionCheck: account.lastConnectionCheck,
      lastConnectionError: account.lastConnectionError,
      createdAt: account.createdAt,
      updatedAt: account.updatedAt
    };
  }
}

export const mgidAccountService = new MgidAccountService();
