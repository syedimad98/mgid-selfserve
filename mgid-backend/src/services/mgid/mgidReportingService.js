import { mgidApiClient } from './mgidApiClient.js';

export class MgidReportingService {
  constructor(client = mgidApiClient) {
    this.client = client;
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

  /**
   * GET /v2/ads/account/{clientId}/statistics/reports
   */
  getCustomReport(clientId, token, query = {}) {
    const params = {
      ...query,
      // OpenAPI specifies style: form, explode: false for metrics & dimensions
      ...(Array.isArray(query.metrics) ? { metrics: query.metrics.join(',') } : {}),
      ...(Array.isArray(query.dimensions) ? { dimensions: query.dimensions.join(',') } : {})
    };

    return this.client.get(`/v2/ads/account/${clientId}/statistics/reports`, {
      token,
      params
    });
  }
}

export const mgidReportingService = new MgidReportingService();
