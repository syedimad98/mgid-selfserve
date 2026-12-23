import { apiClient } from './client';
import type { ApiResponse } from '../types/mgid';

export const reportingApi = {
  async getCampaignStatistics(
    campaignId: number,
    params: {
      clientId?: number;
      limit?: number;
      offset?: number;
      filters?: { dateRange: { dateFrom: string; dateTo: string } };
    }
  ) {
    const { data } = await apiClient.get<
      ApiResponse<{ data: Record<string, unknown>[]; meta: Record<string, unknown>; totals: Record<string, unknown> | null }>
    >(`/reporting/campaigns/${campaignId}/statistics`, { params });
    return data.data;
  },
  async getCustomReport(params: {
    clientId?: number;
    metrics: string[];
    dimensions: string[];
    limit?: number;
    offset?: number;
    filters: {
      dateRange: { dateFrom: string; dateTo: string };
      campaigns?: number[];
    };
    orders?: Record<string, 'asc' | 'desc'>;
  }) {
    const { data } = await apiClient.get<
      ApiResponse<{ data: Record<string, unknown>[]; meta: { total: number; limit: number; offset?: number }; totals: Record<string, unknown> | null }>
    >('/reporting/reports', {
      params: {
        ...params,
        metrics: params.metrics.join(','),
        dimensions: params.dimensions.join(',')
      }
    });
    return data.data;
  }
};
