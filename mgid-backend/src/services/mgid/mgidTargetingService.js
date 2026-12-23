import { mgidApiClient } from './mgidApiClient.js';

export class MgidTargetingService {
  constructor(client = mgidApiClient) {
    this.client = client;
  }

  // --- Providers (Push campaigns) ---
  getProvidersFilter(clientId, campaignId, token, query = {}) {
    return this.client.get(`/v2/ads/account/${clientId}/campaigns/${campaignId}/providers/filters`, {
      token,
      params: query
    });
  }

  replaceProvidersFilter(clientId, campaignId, token, data) {
    return this.client.put(`/v2/ads/account/${clientId}/campaigns/${campaignId}/providers/filters`, {
      token,
      data
    });
  }

  upsertProvidersFilter(clientId, campaignId, token, data) {
    return this.client.patch(`/v2/ads/account/${clientId}/campaigns/${campaignId}/providers/filters`, {
      token,
      data
    });
  }

  deleteProvidersFilter(clientId, campaignId, token) {
    return this.client.delete(`/v2/ads/account/${clientId}/campaigns/${campaignId}/providers/filters`, {
      token
    });
  }

  batchDeleteProvidersFilter(clientId, campaignId, token, data) {
    return this.client.patch(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/providers/filters/batch-delete`,
      { token, data }
    );
  }

  getProvidersQualityFactors(clientId, campaignId, token, query = {}) {
    return this.client.get(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/providers/quality-factors`,
      { token, params: query }
    );
  }

  updateProvidersQualityFactors(clientId, campaignId, token, data) {
    return this.client.patch(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/providers/quality-factors`,
      { token, data }
    );
  }

  getProvidersSelectiveBiddingStats(clientId, campaignId, token, query = {}) {
    return this.client.get(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/providers/selective-bidding-statistics`,
      { token, params: query }
    );
  }

  // --- Sources ---
  getSourcesFilter(clientId, campaignId, token, query = {}) {
    return this.client.get(`/v2/ads/account/${clientId}/campaigns/${campaignId}/sources/filters`, {
      token,
      params: query
    });
  }

  replaceSourcesFilter(clientId, campaignId, token, data) {
    return this.client.put(`/v2/ads/account/${clientId}/campaigns/${campaignId}/sources/filters`, {
      token,
      data
    });
  }

  upsertSourcesFilter(clientId, campaignId, token, data) {
    return this.client.patch(`/v2/ads/account/${clientId}/campaigns/${campaignId}/sources/filters`, {
      token,
      data
    });
  }

  deleteSourcesFilter(clientId, campaignId, token) {
    return this.client.delete(`/v2/ads/account/${clientId}/campaigns/${campaignId}/sources/filters`, {
      token
    });
  }

  batchDeleteSourcesFilter(clientId, campaignId, token, data) {
    return this.client.patch(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/sources/filters/batch-delete`,
      { token, data }
    );
  }

  getSourcesQualityFactors(clientId, campaignId, token, query = {}) {
    return this.client.get(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/sources/quality-factors`,
      { token, params: query }
    );
  }

  updateSourcesQualityFactors(clientId, campaignId, token, data) {
    return this.client.patch(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/sources/quality-factors`,
      { token, data }
    );
  }

  getSourcesSelectiveBiddingStats(clientId, campaignId, token, query = {}) {
    return this.client.get(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/sources/selective-bidding-statistics`,
      { token, params: query }
    );
  }

  // --- Widgets ---
  getWidgetsFilter(clientId, campaignId, token, query = {}) {
    return this.client.get(`/v2/ads/account/${clientId}/campaigns/${campaignId}/widgets/filters`, {
      token,
      params: query
    });
  }

  replaceWidgetsFilter(clientId, campaignId, token, data) {
    return this.client.put(`/v2/ads/account/${clientId}/campaigns/${campaignId}/widgets/filters`, {
      token,
      data
    });
  }

  upsertWidgetsFilter(clientId, campaignId, token, data) {
    return this.client.patch(`/v2/ads/account/${clientId}/campaigns/${campaignId}/widgets/filters`, {
      token,
      data
    });
  }

  deleteWidgetsFilter(clientId, campaignId, token) {
    return this.client.delete(`/v2/ads/account/${clientId}/campaigns/${campaignId}/widgets/filters`, {
      token
    });
  }

  batchDeleteWidgetsFilter(clientId, campaignId, token, data) {
    return this.client.patch(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/widgets/filters/batch-delete`,
      { token, data }
    );
  }

  getWidgetsQualityFactors(clientId, campaignId, token, query = {}) {
    return this.client.get(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/widgets/quality-factors`,
      { token, params: query }
    );
  }

  updateWidgetsQualityFactors(clientId, campaignId, token, data) {
    return this.client.patch(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/widgets/quality-factors`,
      { token, data }
    );
  }

  getWidgetsSelectiveBiddingStats(clientId, campaignId, token, query = {}) {
    return this.client.get(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/widgets/selective-bidding-statistics`,
      { token, params: query }
    );
  }
}

export const mgidTargetingService = new MgidTargetingService();
