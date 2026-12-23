import { mgidApiClient } from './mgidApiClient.js';

export class MgidDictionaryService {
  constructor(client = mgidApiClient) {
    this.client = client;
  }

  getBrowsers() {
    return this.client.get('/v2/ads/dictionaries/browsers');
  }

  getCountries() {
    return this.client.get('/v2/ads/dictionaries/countries');
  }

  getRegions(countryId) {
    return this.client.get(`/v2/ads/dictionaries/countries/${countryId}/regions`);
  }

  getLanguages(lang = 'en') {
    return this.client.get('/v2/ads/dictionaries/languages', { params: { lang } });
  }

  getOperatingSystems() {
    return this.client.get('/v2/ads/dictionaries/operating-systems');
  }

  getSearchFeedProviders() {
    return this.client.get('/v2/ads/dictionaries/search-feed-providers');
  }

  getTrackingMacros(clientId, token) {
    return this.client.get(`/v2/ads/account/${clientId}/dictionaries/tracking-macros`, { token });
  }

  getCallToActions(clientId, campaignId, token) {
    return this.client.get(
      `/v2/ads/account/${clientId}/campaigns/${campaignId}/call-to-actions`,
      { token }
    );
  }
}

export const mgidDictionaryService = new MgidDictionaryService();
