import { Target } from '../../models/Target.js';
import { ApiError } from '../../utils/ApiError.js';
import { recordAudit } from '../../utils/audit.js';
import { mgidApiClient } from './mgidApiClient.js';

export class MgidConversionService {
  constructor(client = mgidApiClient) {
    this.client = client;
  }

  /**
   * GET /v2/ads/account/{clientId}/targets
   */
  listTargets(clientId, token, query = {}) {
    return this.client.get(`/v2/ads/account/${clientId}/targets`, {
      token,
      params: query
    });
  }

  /**
   * POST /v2/ads/account/{clientId}/targets
   */
  async createTarget({ userId, mgidAccountId, clientId, token, payload }) {
    const result = await this.client.post(`/v2/ads/account/${clientId}/targets`, {
      token,
      data: payload
    });

    const remoteId = Number(result?.id);
    if (!Number.isInteger(remoteId) || remoteId <= 0) {
      throw new ApiError(502, 'Invalid target ID returned by MGID API', 'INVALID_MGID_RESPONSE');
    }

    try {
      const localRecord = await Target.create({
        userId,
        mgidAccountId,
        mgidTargetId: remoteId,
        targetType: payload.type,
        name: payload.name,
        details: payload
      });

      return {
        mgid: result,
        target: localRecord
      };
    } catch (dbErr) {
      await recordAudit({
        userId,
        mgidAccountId,
        operation: 'CREATE_TARGET_LOCAL_SYNC_FAILED',
        resourceType: 'Target',
        resourceId: remoteId,
        success: false,
        errorDetails: { message: dbErr.message, mgidTargetId: remoteId }
      });
      throw new ApiError(
        500,
        'Target was created on MGID but failed to persist locally',
        'LOCAL_PERSISTENCE_FAILED',
        { mgidTargetId: remoteId }
      );
    }
  }
}

export const mgidConversionService = new MgidConversionService();
