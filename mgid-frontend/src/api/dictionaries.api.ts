import { apiClient } from './client';
import type { ApiResponse, DictionaryItem } from '../types/mgid';

export const dictionariesApi = {
  async getBrowsers() {
    const { data } = await apiClient.get<ApiResponse<{ data: DictionaryItem[] }>>('/dictionaries/browsers');
    return data.data.data;
  },
  async getCountries() {
    const { data } = await apiClient.get<ApiResponse<{ data: DictionaryItem[] }>>('/dictionaries/countries');
    return data.data.data;
  },
  async getRegions(countryId: number) {
    const { data } = await apiClient.get<ApiResponse<{ data: DictionaryItem[] }>>(
      `/dictionaries/countries/${countryId}/regions`
    );
    return data.data.data;
  },
  async getLanguages(lang = 'en') {
    const { data } = await apiClient.get<ApiResponse<{ data: DictionaryItem[] }>>('/dictionaries/languages', {
      params: { lang }
    });
    return data.data.data;
  },
  async getOperatingSystems() {
    const { data } = await apiClient.get<ApiResponse<{ data: DictionaryItem[] }>>(
      '/dictionaries/operating-systems'
    );
    return data.data.data;
  },
  async getSearchFeedProviders() {
    const { data } = await apiClient.get<ApiResponse<{ data: DictionaryItem[] }>>(
      '/dictionaries/search-feed-providers'
    );
    return data.data.data;
  },
  async getTrackingMacros(clientId?: number) {
    const { data } = await apiClient.get<ApiResponse<{ data: string[] }>>('/dictionaries/tracking-macros', {
      params: clientId ? { clientId } : undefined
    });
    return data.data.data;
  },
  async getCallToActions(campaignId: number, clientId?: number) {
    const { data } = await apiClient.get<ApiResponse<{ data: { id: number; name: string; lang: string }[] }>>(
      `/dictionaries/campaigns/${campaignId}/call-to-actions`,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data.data;
  }
};
