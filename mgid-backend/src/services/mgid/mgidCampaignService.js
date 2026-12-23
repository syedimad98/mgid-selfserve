import { Campaign } from '../../models/Campaign.js';
import { ApiError } from '../../utils/ApiError.js';
import { recordAudit } from '../../utils/audit.js';
import { mgidApiClient } from './mgidApiClient.js';

export class MgidCampaignService {
  constructor(client = mgidApiClient) {
    this.client = client;
  }

  /**
   * List campaigns created/managed via AdBliss for this user and MGID account.
   */
  listLocalCampaigns(userId, mgidAccountId) {
    return Campaign.find({
      userId,
      mgidAccountId,
      status: { $ne: 'deleted' }
    }).sort({ createdAt: -1 });
  }

  /**
   * Sync local campaigns with live MGID statuses and names.
   */
  async syncLocalCampaigns(userId, mgidAccountId, clientId, token) {
    const locals = await this.listLocalCampaigns(userId, mgidAccountId);
    await Promise.allSettled(
      locals.map(async (c) => {
        const remote = await this.getCampaign(clientId, c.mgidCampaignId, token);
        const remoteStatus = remote?.status?.name || c.status;
        await Campaign.findOneAndUpdate(
          { _id: c._id, userId, mgidAccountId },
          {
            ...(remote?.name ? { name: remote.name } : {}),
            status: remoteStatus,
            'syncMetadata.lastSyncedAt': new Date(),
            'syncMetadata.syncStatus': 'synced'
          }
        );
      })
    );
    return this.listLocalCampaigns(userId, mgidAccountId);
  }

  /**
   * GET /v2/ads/account/{clientId}/campaigns
   */
  listCampaigns(clientId, token, query = {}) {
    return this.client.get(`/v2/ads/account/${clientId}/campaigns`, {
      token,
      params: query
    });
  }

  /**
   * POST /v2/ads/account/{clientId}/campaigns
   * Creates campaign on MGID and stores local synchronization reference.
   */
  async createCampaign({ userId, mgidAccountId, clientId, token, payload }) {
    const result = await this.client.post(`/v2/ads/account/${clientId}/campaigns`, {
      token,
      data: payload
    });

    const remoteId = Number(result?.id);
    if (!Number.isInteger(remoteId) || remoteId <= 0) {
      throw new ApiError(502, 'Invalid campaign ID returned by MGID API', 'INVALID_MGID_RESPONSE');
    }

    try {
      const localRecord = await Campaign.create({
        userId,
        mgidAccountId,
        mgidCampaignId: remoteId,
        name: payload.name,
        type: payload.type,
        status: result?.status?.name || 'unknown',
        localData: payload,
        syncMetadata: {
          lastSyncedAt: new Date(),
          syncStatus: 'synced'
        }
      });

      return {
        mgid: result,
        campaign: localRecord
      };
    } catch (dbErr) {
      await recordAudit({
        userId,
        mgidAccountId,
        operation: 'CREATE_CAMPAIGN_LOCAL_SYNC_FAILED',
        resourceType: 'Campaign',
        resourceId: remoteId,
        success: false,
        errorDetails: { message: dbErr.message, mgidCampaignId: remoteId }
      });
      throw new ApiError(
        500,
        'Campaign was created on MGID but failed to persist locally',
        'LOCAL_PERSISTENCE_FAILED',
        { mgidCampaignId: remoteId }
      );
    }
  }

  /**
   * GET /v2/ads/account/{clientId}/campaigns/{campaignId}
   */
  getCampaign(clientId, campaignId, token) {
    return this.client.get(`/v2/ads/account/${clientId}/campaigns/${campaignId}`, { token });
  }

  /**
   * PATCH /v2/ads/account/{clientId}/campaigns/{campaignId}
   */
  async updateCampaign({ userId, mgidAccountId, clientId, campaignId, token, payload }) {
    const existing = await Campaign.findOne({
      userId,
      mgidAccountId,
      mgidCampaignId: Number(campaignId)
    });
    if (!existing) {
      throw new ApiError(404, 'Campaign not found for this user and account', 'CAMPAIGN_NOT_FOUND');
    }

    await this.client.patch(`/v2/ads/account/${clientId}/campaigns/${campaignId}`, {
      token,
      data: payload
    });

    const mergedLocalData = {
      ...(existing.localData || {}),
      ...payload
    };

    await Campaign.findOneAndUpdate(
      { userId, mgidAccountId, mgidCampaignId: Number(campaignId) },
      {
        ...(payload.name ? { name: payload.name } : {}),
        localData: mergedLocalData,
        'syncMetadata.lastSyncedAt': new Date(),
        'syncMetadata.syncStatus': 'synced'
      }
    );

    return { id: Number(campaignId), updated: true };
  }

  /**
   * DELETE /v2/ads/account/{clientId}/campaigns/{campaignId}
   */
  async deleteCampaign({ userId, mgidAccountId, clientId, campaignId, token }) {
    const existing = await Campaign.findOne({
      userId,
      mgidAccountId,
      mgidCampaignId: Number(campaignId)
    });
    if (!existing) {
      throw new ApiError(404, 'Campaign not found for this user and account', 'CAMPAIGN_NOT_FOUND');
    }

    await this.client.delete(`/v2/ads/account/${clientId}/campaigns/${campaignId}`, { token });

    await Campaign.findOneAndUpdate(
      { userId, mgidAccountId, mgidCampaignId: Number(campaignId) },
      {
        status: 'deleted',
        'syncMetadata.lastSyncedAt': new Date(),
        'syncMetadata.syncStatus': 'synced'
      }
    );

    return { id: Number(campaignId), deleted: true };
  }

  /**
   * PATCH /v2/ads/account/{clientId}/campaigns/{campaignId}/status
   */
  async changeCampaignStatus({ userId, mgidAccountId, clientId, campaignId, token, status }) {
    const existing = await Campaign.findOne({
      userId,
      mgidAccountId,
      mgidCampaignId: Number(campaignId)
    });
    if (!existing) {
      throw new ApiError(404, 'Campaign not found for this user and account', 'CAMPAIGN_NOT_FOUND');
    }

    const result = await this.client.patch(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/status`,
      {
        token,
        data: { status }
      }
    );

    await Campaign.findOneAndUpdate(
      { userId, mgidAccountId, mgidCampaignId: Number(campaignId) },
      {
        status: result?.status?.name || status,
        'syncMetadata.lastSyncedAt': new Date(),
        'syncMetadata.syncStatus': 'synced'
      }
    );

    return result;
  }

  /**
   * GET /v2/ads/account/{clientId}/campaigns/{campaignId}/statistics
   */
  getCampaignStatistics(clientId, campaignId, token, query = {}) {
    return this.client.get(`/v2/ads/account/${clientId}/campaigns/${campaignId}/statistics`, {
      token,
      params: query
    });
  }
}

export const mgidCampaignService = new MgidCampaignService();
