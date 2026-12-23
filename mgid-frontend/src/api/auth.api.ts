import { apiClient } from './client';
import type { ApiResponse, User } from '../types/mgid';

export const authApi = {
  async register(payload: { name: string; email: string; password: string }) {
    const { data } = await apiClient.post<ApiResponse<{ token: string; user: User }>>('/auth/register', payload);
    return data.data;
  },
  async login(payload: { email: string; password: string }) {
    const { data } = await apiClient.post<ApiResponse<{ token: string; user: User }>>('/auth/login', payload);
    return data.data;
  },
  async me() {
    const { data } = await apiClient.get<ApiResponse<User>>('/auth/me');
    return data.data;
  },
  async logout() {
    const { data } = await apiClient.post<ApiResponse<Record<string, never>>>('/auth/logout');
    return data.data;
  }
};
