import apiClient from './apiClient';
import type { NotificationCenterResponse, NotificationDto } from '../types/dashboard';

export const notificationService = {
  async getCenter(): Promise<NotificationCenterResponse> {
    const { data } = await apiClient.get<NotificationCenterResponse>('/notifications');
    return data;
  },

  async markRead(notificationId: number): Promise<NotificationDto> {
    const { data } = await apiClient.post<NotificationDto>(`/notifications/${notificationId}/read`);
    return data;
  },

  async markAllRead(): Promise<void> {
    await apiClient.post('/notifications/read-all');
  },
};
