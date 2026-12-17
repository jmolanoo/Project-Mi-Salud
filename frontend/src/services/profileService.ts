import apiClient from './apiClient';
import type { ChangePasswordPayload } from '../types/auth';
import type { UpdatePatientPayload, UserProfile } from '../types/user';

export const profileService = {
  async getProfile(): Promise<UserProfile> {
    const { data } = await apiClient.get<UserProfile>('/profile');
    return data;
  },

  async updateProfile(payload: UpdatePatientPayload): Promise<UserProfile> {
    const { data } = await apiClient.put<UserProfile>('/profile', payload);
    return data;
  },

  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    await apiClient.put('/profile/password', payload);
  },

  async updateProfilePicture(file: File): Promise<UserProfile> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<UserProfile>('/profile/picture', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
};
