import apiClient from './apiClient';
import type { ClinicLocationDto, ScheduleBlockDto, SpecialtyConfigDto } from '../types/appointment';
import type { RoleName, ScheduleBlockStatus } from '../types/common';
import type { SaveClinicLocationPayload, UpdateSpecialtyConfigPayload } from '../types/dashboard';
import type { AuditLogPageResponse } from '../types/enterprise';
import type {
  AdminUpdateUserPayload,
  AssignRolePayload,
  RegisterStaffPayload,
  UserProfile,
  UserSummary,
} from '../types/user';

export const adminService = {
  async getStaffByRole(role: RoleName, documentNumber?: string): Promise<UserSummary[]> {
    const { data } = await apiClient.get<UserSummary[]>('/admin/staff', {
      params: {
        role,
        ...(documentNumber ? { documentNumber } : {}),
      },
    });
    return data;
  },

  async registerStaff(payload: RegisterStaffPayload): Promise<UserProfile> {
    const { data } = await apiClient.post<UserProfile>('/admin/staff', payload);
    return data;
  },

  async searchUserByDocument(documentNumber: string): Promise<UserSummary> {
    const { data } = await apiClient.get<UserSummary>('/admin/users/search', {
      params: { documentNumber },
    });
    return data;
  },

  async assignRole(userId: number, payload: AssignRolePayload): Promise<UserSummary> {
    const { data } = await apiClient.put<UserSummary>(`/admin/users/${userId}/role`, payload);
    return data;
  },

  async getScheduleBlocks(status?: ScheduleBlockStatus): Promise<ScheduleBlockDto[]> {
    const { data } = await apiClient.get<ScheduleBlockDto[]>('/admin/schedule-blocks', {
      params: status ? { status } : undefined,
    });
    return data;
  },

  async approveScheduleBlock(blockId: number, reviewNotes?: string): Promise<ScheduleBlockDto> {
    const { data } = await apiClient.post<ScheduleBlockDto>(`/admin/schedule-blocks/${blockId}/approve`, {
      reviewNotes: reviewNotes || null,
    });
    return data;
  },

  async rejectScheduleBlock(blockId: number, reviewNotes?: string): Promise<ScheduleBlockDto> {
    const { data } = await apiClient.post<ScheduleBlockDto>(`/admin/schedule-blocks/${blockId}/reject`, {
      reviewNotes: reviewNotes || null,
    });
    return data;
  },

  async updateUser(userId: number, payload: AdminUpdateUserPayload): Promise<UserSummary> {
    const { data } = await apiClient.put<UserSummary>(`/admin/users/${userId}`, payload);
    return data;
  },

  async setUserActive(userId: number, active: boolean): Promise<UserSummary> {
    const { data } = await apiClient.patch<UserSummary>(`/admin/users/${userId}/active`, null, {
      params: { active },
    });
    return data;
  },

  async getAllLocations(): Promise<ClinicLocationDto[]> {
    const { data } = await apiClient.get<ClinicLocationDto[]>('/admin/locations');
    return data;
  },

  async createLocation(payload: SaveClinicLocationPayload): Promise<ClinicLocationDto> {
    const { data } = await apiClient.post<ClinicLocationDto>('/admin/locations', payload);
    return data;
  },

  async updateLocation(id: number, payload: SaveClinicLocationPayload): Promise<ClinicLocationDto> {
    const { data } = await apiClient.put<ClinicLocationDto>(`/admin/locations/${id}`, payload);
    return data;
  },

  async toggleLocationActive(id: number, active: boolean): Promise<ClinicLocationDto> {
    const { data } = await apiClient.patch<ClinicLocationDto>(`/admin/locations/${id}/active`, null, {
      params: { active },
    });
    return data;
  },

  async getAllSpecialties(): Promise<SpecialtyConfigDto[]> {
    const { data } = await apiClient.get<SpecialtyConfigDto[]>('/admin/specialties');
    return data;
  },

  async updateSpecialty(id: number, payload: UpdateSpecialtyConfigPayload): Promise<SpecialtyConfigDto> {
    const { data } = await apiClient.put<SpecialtyConfigDto>(`/admin/specialties/${id}`, payload);
    return data;
  },

  async getAuditLogs(
    action?: string,
    resourceType?: string,
    page = 0,
    size = 25
  ): Promise<AuditLogPageResponse> {
    const { data } = await apiClient.get<AuditLogPageResponse>('/admin/audit-logs', {
      params: {
        ...(action ? { action } : {}),
        ...(resourceType ? { resourceType } : {}),
        page,
        size,
      },
    });
    return data;
  },
};
