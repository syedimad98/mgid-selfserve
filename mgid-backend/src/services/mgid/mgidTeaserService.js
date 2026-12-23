import { Teaser } from '../../models/Teaser.js';
import { ApiError } from '../../utils/ApiError.js';
import { recordAudit } from '../../utils/audit.js';
import { mgidApiClient } from './mgidApiClient.js';
import { mgidMediaService } from './mgidMediaService.js';

export class MgidTeaserService {
  constructor(client = mgidApiClient, mediaService = mgidMediaService) {
    this.client = client;
    this.mediaService = mediaService;
  }

  /**
   * List teasers created/managed via AdBliss for this user and MGID account.
   */
  listLocalTeasers(userId, mgidAccountId) {
    return Teaser.find({ userId, mgidAccountId }).sort({ createdAt: -1 });
  }

  /**
   * Sync local teasers with live MGID statuses and titles.
   */
  async syncLocalTeasers(userId, mgidAccountId, clientId, token) {
    const locals = await this.listLocalTeasers(userId, mgidAccountId);
    await Promise.allSettled(
      locals.map(async (t) => {
        const remote = await this.getTeaser(clientId, t.mgidTeaserId, token);
        const remoteStatus = remote?.status?.code || remote?.status || t.status;
        await Teaser.findOneAndUpdate(
          { _id: t._id, userId, mgidAccountId },
          {
            ...(remote?.title ? { title: remote.title } : {}),
            status: remoteStatus,
            'syncMetadata.lastSyncedAt': new Date(),
            'syncMetadata.syncStatus': 'synced'
          }
        );
      })
    );
    return this.listLocalTeasers(userId, mgidAccountId);
  }

  /**
   * GET /v2/ads/account/{clientId}/teasers
   */
  listTeasers(clientId, token, query = {}) {
    return this.client.get(`/v2/ads/account/${clientId}/teasers`, {
      token,
      params: query
    });
  }

  /**
   * Full teaser creation workflow:
   * 1. Verify campaign exists on MGID
   * 2. Upload mediaUrl to MGID media library (unless mediaId is already provided)
   * 3. Create teaser with campaignId, title, url, mediaId, and optional fields
   * 4. Save local Teaser synchronization record
   */
  async createTeaser({ userId, mgidAccountId, clientId, token, payload }) {
    const { campaignId, mediaUrl, mediaId: providedMediaId, title, url, description, callToActionId, adType, price, oldPrice } = payload;

    // 1. Verify campaign exists on MGID
    await this.client.get(`/v2/ads/account/${clientId}/campaigns/${campaignId}`, { token });

    // 2. Upload media if mediaUrl is provided
    let resolvedMediaId = providedMediaId;
    let mediaResult = null;
    if (mediaUrl) {
      mediaResult = await this.mediaService.uploadMedia(clientId, token, mediaUrl);
      resolvedMediaId = mediaResult?.id;
    }

    if (!resolvedMediaId) {
      throw new ApiError(400, 'Either mediaUrl or mediaId is required to create a teaser', 'MEDIA_REQUIRED');
    }

    // 3. Create teaser on MGID
    const teaserPayload = {
      campaignId,
      url,
      title,
      mediaId: resolvedMediaId,
      ...(description !== undefined ? { description } : {}),
      ...(callToActionId !== undefined ? { callToActionId } : {}),
      ...(adType !== undefined ? { adType } : {}),
      ...(price !== undefined ? { price } : {}),
      ...(oldPrice !== undefined ? { oldPrice } : {})
    };

    const result = await this.client.post(`/v2/ads/account/${clientId}/teasers`, {
      token,
      data: teaserPayload
    });

    const remoteId = Number(result?.id);
    if (!Number.isInteger(remoteId) || remoteId <= 0) {
      throw new ApiError(502, 'Invalid teaser ID returned by MGID API', 'INVALID_MGID_RESPONSE');
    }

    // 4. Save local synchronization reference
    try {
      const localRecord = await Teaser.create({
        userId,
        mgidAccountId,
        campaignId,
        mgidTeaserId: remoteId,
        mediaId: resolvedMediaId,
        title,
        destinationUrl: url,
        description: description ?? null,
        status: result?.status?.code || result?.status || 'unknown',
        syncMetadata: {
          lastSyncedAt: new Date(),
          syncStatus: 'synced'
        }
      });

      return {
        mgid: result,
        media: mediaResult,
        teaser: localRecord
      };
    } catch (dbErr) {
      await recordAudit({
        userId,
        mgidAccountId,
        operation: 'CREATE_TEASER_LOCAL_SYNC_FAILED',
        resourceType: 'Teaser',
        resourceId: remoteId,
        success: false,
        errorDetails: { message: dbErr.message, mgidTeaserId: remoteId, mediaId: resolvedMediaId }
      });
      throw new ApiError(
        500,
        'Teaser was created on MGID but failed to persist locally',
        'LOCAL_PERSISTENCE_FAILED',
        { mgidTeaserId: remoteId, mediaId: resolvedMediaId }
      );
    }
  }

  /**
   * GET /v2/ads/account/{clientId}/teasers/{teaserId}
   */
  getTeaser(clientId, teaserId, token, query = {}) {
    return this.client.get(`/v2/ads/account/${clientId}/teasers/${teaserId}`, {
      token,
      params: query
    });
  }

  /**
   * PATCH /v2/ads/account/{clientId}/teasers/{teaserId}
   * OpenAPI PatchTeaserInputModel only permits priceOfClick.
   */
  async updateTeaser({ userId, mgidAccountId, clientId, teaserId, token, priceOfClick }) {
    const existing = await Teaser.findOne({
      userId,
      mgidAccountId,
      mgidTeaserId: Number(teaserId)
    });
    if (!existing) {
      throw new ApiError(404, 'Teaser not found for this user and account', 'TEASER_NOT_FOUND');
    }

    await this.client.patch(`/v2/ads/account/${clientId}/teasers/${teaserId}`, {
      token,
      data: { priceOfClick }
    });

    await Teaser.findOneAndUpdate(
      { userId, mgidAccountId, mgidTeaserId: Number(teaserId) },
      {
        'syncMetadata.lastSyncedAt': new Date(),
        'syncMetadata.syncStatus': 'synced'
      }
    );

    return { id: Number(teaserId), priceOfClick, updated: true };
  }

  /**
   * DELETE /v2/ads/account/{clientId}/teasers/{teaserId}
   */
  async deleteTeaser({ userId, mgidAccountId, clientId, teaserId, token }) {
    const existing = await Teaser.findOne({
      userId,
      mgidAccountId,
      mgidTeaserId: Number(teaserId)
    });
    if (!existing) {
      throw new ApiError(404, 'Teaser not found for this user and account', 'TEASER_NOT_FOUND');
    }

    await this.client.delete(`/v2/ads/account/${clientId}/teasers/${teaserId}`, { token });

    await Teaser.findOneAndDelete({ userId, mgidAccountId, mgidTeaserId: Number(teaserId) });

    return { id: Number(teaserId), deleted: true };
  }

  /**
   * PATCH /v2/ads/account/{clientId}/teasers/{teaserId}/status
   */
  async changeTeaserStatus({ userId, mgidAccountId, clientId, teaserId, token, status }) {
    const existing = await Teaser.findOne({
      userId,
      mgidAccountId,
      mgidTeaserId: Number(teaserId)
    });
    if (!existing) {
      throw new ApiError(404, 'Teaser not found for this user and account', 'TEASER_NOT_FOUND');
    }

    const result = await this.client.patch(
      `/v2/ads/account/${clientId}/teasers/${teaserId}/status`,
      {
        token,
        data: { status }
      }
    );

    await Teaser.findOneAndUpdate(
      { userId, mgidAccountId, mgidTeaserId: Number(teaserId) },
      {
        status: result?.status || status,
        'syncMetadata.lastSyncedAt': new Date(),
        'syncMetadata.syncStatus': 'synced'
      }
    );

    return result;
  }

  /**
   * GET /v2/ads/account/{clientId}/teasers/{teaserId}/statistics
   */
  getTeaserStatistics(clientId, teaserId, token, query = {}) {
    return this.client.get(`/v2/ads/account/${clientId}/teasers/${teaserId}/statistics`, {
      token,
      params: query
    });
  }
}

export const mgidTeaserService = new MgidTeaserService();
