import { apiClient } from './client';
import type { ApiResponse, MediaAsset } from '../types/mgid';

export const mediaApi = {
  async upload(url: string, clientId?: number) {
    const { data } = await apiClient.post<ApiResponse<MediaAsset>>(
      '/media',
      { url },
      { params: clientId ? { clientId } : undefined }
    );
    return data.data;
  },
  async uploadFile(file: File, clientId?: number) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<ApiResponse<MediaAsset>>('/media/upload-file', formData, {
      params: clientId ? { clientId } : undefined,
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return data.data;
  }
};
