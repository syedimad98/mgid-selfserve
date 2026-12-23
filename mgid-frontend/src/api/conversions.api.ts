import { apiClient } from './client';
import type { ApiResponse, TargetItem } from '../types/mgid';

export const conversionsApi = {
  async listTargets(params?: { clientId?: number; limit?: number; offset?: number }) {
    const { data } = await apiClient.get<ApiResponse<{ data: TargetItem[] }>>('/conversions/targets', {
      params
    });
    return data.data;
  },
  async createTarget(payload: Record<string, unknown>, clientId?: number) {
    const { data } = await apiClient.post<ApiResponse<{ mgid: { id: number }; target: unknown }>>(
      '/conversions/targets',
      payload,
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  }
};
