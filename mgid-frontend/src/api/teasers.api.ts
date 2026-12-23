import { apiClient } from './client';
import type { ApiResponse, TeaserItem } from '../types/mgid';

export interface LocalTeaserRecord {
  _id: string;
  campaignId: number;
  mgidTeaserId: number;
  mediaId: number;
  title: string;
  destinationUrl: string;
  status: string;
  createdAt: string;
}

export const teasersApi = {
  async listLocal(clientId?: number) {
    const { data } = await apiClient.get<ApiResponse<LocalTeaserRecord[]>>('/teasers/local', {
      params: clientId ? { clientId } : undefined
    });
    return data.data;
  },
  async syncLocal(clientId?: number) {
    const { data } = await apiClient.post<ApiResponse<LocalTeaserRecord[]>>(
      '/teasers/local/sync',
      {},
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async list(params: {
    clientId?: number;
    limit?: number;
    offset?: number;
    filters?: Record<string, unknown>;
  }) {
    const { data } = await apiClient.get<
      ApiResponse<{ data: TeaserItem[]; meta: { total: number; limit: number; offset?: number } }>
    >('/teasers', { params });
    return data.data;
  },
  async get(teaserId: number, clientId?: number) {
    const { data } = await apiClient.get<ApiResponse<TeaserItem>>(`/teasers/${teaserId}`, {
      params: clientId ? { clientId } : undefined
    });
    return data.data;
  },
  async create(payload: Record<string, unknown>, clientId?: number) {
    const { data } = await apiClient.post<ApiResponse<{ mgid: { id: number }; media: unknown; teaser: unknown }>>(
      '/teasers',
      payload,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async updatePrice(teaserId: number, priceOfClick: number, clientId?: number) {
    const { data } = await apiClient.patch<ApiResponse<{ id: number; priceOfClick: number; updated: boolean }>>(
      `/teasers/${teaserId}`,
      { priceOfClick },
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async remove(teaserId: number, clientId?: number) {
    const { data } = await apiClient.delete<ApiResponse<{ id: number; deleted: boolean }>>(
      `/teasers/${teaserId}`,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async changeStatus(teaserId: number, status: 'active' | 'paused', clientId?: number) {
    const { data } = await apiClient.patch<ApiResponse<{ status: string }>>(
      `/teasers/${teaserId}/status`,
      { status },
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async getStatistics(
    teaserId: number,
    params: {
      clientId?: number;
      limit?: number;
      offset?: number;
      filters?: { dateRange: { dateFrom: string; dateTo: string }; widget?: number };
    }
  ) {
    const { data } = await apiClient.get<ApiResponse<{ data: Record<string, unknown>[]; meta: Record<string, unknown>; totals: Record<string, unknown> | null }>>(
      `/teasers/${teaserId}/statistics`,
      { params }
    );
    return data.data;
  }
};
