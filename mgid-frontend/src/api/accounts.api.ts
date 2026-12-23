import { apiClient } from './client';
import type { ApiResponse, CampaignItem, MgidAccount } from '../types/mgid';

export const accountsApi = {
  async saveCredentials(payload: { clientId: number; apiToken: string }) {
    const { data } = await apiClient.post<ApiResponse<MgidAccount>>('/accounts/credentials', payload);
    return data.data;
  },
  async testConnection(clientId: number) {
    const { data } = await apiClient.post<
      ApiResponse<{ connected: boolean; account: MgidAccount; sampleCampaignCount: number }>
    >('/accounts/test-connection', { clientId });
    return data.data;
  },
  async getStatus(clientId?: number) {
    const { data } = await apiClient.get<ApiResponse<MgidAccount[]>>('/accounts/status', {
      params: clientId ? { clientId } : undefined
    });
    return data.data;
  },
  async getCampaigns(params: {
    clientId?: number;
    limit?: number;
    offset?: number;
    filters: { fields: string[]; search?: string; statuses?: string[]; campaignTypes?: string[] };
  }) {
    const { data } = await apiClient.get<
      ApiResponse<{ data: CampaignItem[]; meta: { total: number; limit: number; offset?: number } }>
    >('/accounts/campaigns', { params });
    return data.data;
  }
};
