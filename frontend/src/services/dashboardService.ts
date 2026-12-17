import apiClient from './apiClient';
import type {
  AdminAnalyticsDto,
  MedicalDashboardDto,
  PatientDashboardDto,
  SupportDashboardDto,
} from '../types/dashboard';

export const dashboardService = {
  async getPatientDashboard(): Promise<PatientDashboardDto> {
    const { data } = await apiClient.get<PatientDashboardDto>('/patient/dashboard');
    return data;
  },

  async getMedicalDashboard(): Promise<MedicalDashboardDto> {
    const { data } = await apiClient.get<MedicalDashboardDto>('/medical-staff/dashboard');
    return data;
  },

  async getSupportDashboard(): Promise<SupportDashboardDto> {
    const { data } = await apiClient.get<SupportDashboardDto>('/support-staff/dashboard');
    return data;
  },

  async getAdminDashboard(): Promise<AdminAnalyticsDto> {
    const { data } = await apiClient.get<AdminAnalyticsDto>('/admin/dashboard');
    return data;
  },
};
