import { apiClient } from './client';
import type { ApiResponse } from '../types/mgid';

type TargetingResource = 'providers' | 'sources' | 'widgets';

export const targetingApi = {
  async getFilters(resource: TargetingResource, campaignId: number, clientId?: number) {
    const { data } = await apiClient.get<ApiResponse<{ filterType: string; data: unknown[]; meta: Record<string, unknown> }>>(
      `/targeting/campaigns/${campaignId}/${resource}/filters`,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async replaceFilters(resource: TargetingResource, campaignId: number, payload: Record<string, unknown>, clientId?: number) {
    const { data } = await apiClient.put<ApiResponse<unknown>>(
      `/targeting/campaigns/${campaignId}/${resource}/filters`,
      payload,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async deleteFilters(resource: TargetingResource, campaignId: number, clientId?: number) {
    const { data } = await apiClient.delete<ApiResponse<unknown>>(
      `/targeting/campaigns/${campaignId}/${resource}/filters`,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async getQualityFactors(resource: TargetingResource, campaignId: number, clientId?: number) {
    const { data } = await apiClient.get<ApiResponse<{ data: unknown[]; meta: Record<string, unknown> }>>(
      `/targeting/campaigns/${campaignId}/${resource}/quality-factors`,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async updateQualityFactors(resource: TargetingResource, campaignId: number, payload: { data: unknown[] }, clientId?: number) {
    const { data } = await apiClient.patch<ApiResponse<unknown>>(
      `/targeting/campaigns/${campaignId}/${resource}/quality-factors`,
      payload,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  }
};
