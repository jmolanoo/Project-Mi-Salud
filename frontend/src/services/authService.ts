import apiClient from './apiClient';
import type {
  AuthResponse,
  CompleteRegistrationPayload,
  LoginPayload,
  RegisterStartPayload,
  RegisterStartResponse,
  ResetPasswordPayload,
  ValidateCodePayload,
} from '../types/auth';
import type { UserProfile } from '../types/user';

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  async startRegistration(payload: RegisterStartPayload): Promise<RegisterStartResponse> {
    const { data } = await apiClient.post<RegisterStartResponse>('/auth/register/start', payload);
    return data;
  },

  async resendRegistrationCode(payload: RegisterStartPayload): Promise<RegisterStartResponse> {
    const { data } = await apiClient.post<RegisterStartResponse>('/auth/register/resend', payload);
    return data;
  },

  async validateCode(payload: ValidateCodePayload): Promise<void> {
    await apiClient.post('/auth/register/validate-code', payload);
  },

  async completeRegistration(payload: CompleteRegistrationPayload): Promise<void> {
    await apiClient.post('/auth/register/complete', payload);
  },

  async startForgotPassword(payload: RegisterStartPayload): Promise<RegisterStartResponse> {
    const { data } = await apiClient.post<RegisterStartResponse>('/auth/forgot-password/start', payload);
    return data;
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<void> {
    await apiClient.post('/auth/forgot-password/reset', payload);
  },

  async me(): Promise<UserProfile> {
    const { data } = await apiClient.get<UserProfile>('/auth/me');
    return data;
  },

  async refresh(): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/refresh');
    return data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },
};
