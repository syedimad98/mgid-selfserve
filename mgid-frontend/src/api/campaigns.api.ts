import { apiClient } from './client';
import type { ApiResponse, CampaignItem } from '../types/mgid';

export interface LocalCampaignRecord {
  _id: string;
  mgidCampaignId: number;
  name: string;
  type: string;
  status: string;
  createdAt: string;
}

export const campaignsApi = {
  async listLocal(clientId?: number) {
    const { data } = await apiClient.get<ApiResponse<LocalCampaignRecord[]>>('/campaigns/local', {
      params: clientId ? { clientId } : undefined
    });
    return data.data;
  },
  async syncLocal(clientId?: number) {
    const { data } = await apiClient.post<ApiResponse<LocalCampaignRecord[]>>(
      '/campaigns/local/sync',
      {},
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async list(params: {
    clientId?: number;
    limit?: number;
    offset?: number;
    filters?: { fields: string[]; search?: string; statuses?: string[]; campaignTypes?: string[] };
  }) {
    const { data } = await apiClient.get<
      ApiResponse<{ data: CampaignItem[]; meta: { total: number; limit: number; offset?: number } }>
    >('/campaigns', { params });
    return data.data;
  },
  async get(campaignId: number, clientId?: number) {
    const { data } = await apiClient.get<ApiResponse<CampaignItem>>(`/campaigns/${campaignId}`, {
      params: clientId ? { clientId } : undefined
    });
    return data.data;
  },
  async create(payload: Record<string, unknown>, clientId?: number) {
    const { data } = await apiClient.post<ApiResponse<{ mgid: { id: number }; campaign: unknown }>>(
      '/campaigns',
      payload,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async update(campaignId: number, payload: Record<string, unknown>, clientId?: number) {
    const { data } = await apiClient.patch<ApiResponse<{ id: number; updated: boolean }>>(
      `/campaigns/${campaignId}`,
      payload,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async remove(campaignId: number, clientId?: number) {
    const { data } = await apiClient.delete<ApiResponse<{ id: number; deleted: boolean }>>(
      `/campaigns/${campaignId}`,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async changeStatus(campaignId: number, status: 'active' | 'paused', clientId?: number) {
    const { data } = await apiClient.patch<ApiResponse<{ status: { id: number; name: string; reason?: string | null } }>>(
      `/campaigns/${campaignId}/status`,
      { status },
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async getStatistics(
    campaignId: number,
    params: {
      clientId?: number;
      limit?: number;
      offset?: number;
      filters?: { dateRange: { dateFrom: string; dateTo: string } };
    }
  ) {
    const { data } = await apiClient.get<ApiResponse<{ data: Record<string, unknown>[]; meta: Record<string, unknown>; totals: Record<string, unknown> | null }>>(
      `/campaigns/${campaignId}/statistics`,
      { params }
    );
    return data.data;
  }
};
