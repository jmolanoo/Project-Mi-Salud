import apiClient from './apiClient';
import type { AppointmentDto, DayAppointmentsResponse, DoctorCalendarResponse, ScheduleBlockDto, CreateScheduleBlockPayload } from '../types/appointment';
import type { DocumentType } from '../types/common';
import type { DocumentDto, PatientClinicalSummaryDto, ResultClinicalStatus } from '../types/document';
import type {
  AppointmentSummaryDto,
  ClinicalEncounterDto,
  SaveEncounterPayload,
} from '../types/encounter';
import type { CreateOrderPayload, OrderDto } from '../types/order';
import type {
  UpdateClinicalProfilePayload,
  UserProfile,
  UserSummary,
} from '../types/user';

export const medicalStaffService = {
  async getTodayAppointments(): Promise<DayAppointmentsResponse> {
    const { data } = await apiClient.get<DayAppointmentsResponse>('/medical-staff/appointments/today');
    return data;
  },

  async getUpcomingAppointments(): Promise<AppointmentDto[]> {
    const { data } = await apiClient.get<AppointmentDto[]>('/medical-staff/appointments/upcoming');
    return data;
  },

  async getCalendar(startDate?: string, endDate?: string): Promise<DoctorCalendarResponse> {
    const { data } = await apiClient.get<DoctorCalendarResponse>('/medical-staff/appointments/calendar', {
      params: {
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      },
    });
    return data;
  },

  async startAppointment(appointmentId: number): Promise<AppointmentDto> {
    const { data } = await apiClient.post<AppointmentDto>(`/medical-staff/appointments/${appointmentId}/start`);
    return data;
  },

  async markNoShow(appointmentId: number): Promise<AppointmentDto> {
    const { data } = await apiClient.post<AppointmentDto>(`/medical-staff/appointments/${appointmentId}/no-show`);
    return data;
  },

  async getScheduleBlocks(): Promise<ScheduleBlockDto[]> {
    const { data } = await apiClient.get<ScheduleBlockDto[]>('/medical-staff/schedule-blocks');
    return data;
  },

  async createScheduleBlock(payload: CreateScheduleBlockPayload): Promise<ScheduleBlockDto> {
    const { data } = await apiClient.post<ScheduleBlockDto>('/medical-staff/schedule-blocks', payload);
    return data;
  },

  async cancelScheduleBlock(blockId: number): Promise<void> {
    await apiClient.delete(`/medical-staff/schedule-blocks/${blockId}`);
  },

  async getAppointmentDetail(appointmentId: number): Promise<AppointmentDto> {
    const { data } = await apiClient.get<AppointmentDto>(`/medical-staff/appointments/${appointmentId}`);
    return data;
  },

  async getAppointmentWorkspace(appointmentId: number): Promise<AppointmentSummaryDto> {
    const { data } = await apiClient.get<AppointmentSummaryDto>(
      `/medical-staff/appointments/${appointmentId}/encounter`
    );
    return data;
  },

  async saveEncounterDraft(
    appointmentId: number,
    payload: SaveEncounterPayload
  ): Promise<ClinicalEncounterDto> {
    const { data } = await apiClient.put<ClinicalEncounterDto>(
      `/medical-staff/appointments/${appointmentId}/encounter`,
      payload
    );
    return data;
  },

  async addEncounterAddendum(appointmentId: number, note: string): Promise<ClinicalEncounterDto> {
    const { data } = await apiClient.post<ClinicalEncounterDto>(
      `/medical-staff/appointments/${appointmentId}/encounter/addendum`,
      { note }
    );
    return data;
  },

  async createOrder(appointmentId: number, payload: CreateOrderPayload): Promise<OrderDto> {
    const { data } = await apiClient.post<OrderDto>(
      `/medical-staff/appointments/${appointmentId}/orders`,
      payload
    );
    return data;
  },

  async uploadAppointmentDocument(
    appointmentId: number,
    documentType: DocumentType,
    file: File,
    clinicalNotes?: string
  ): Promise<DocumentDto> {
    const formData = new FormData();
    formData.append('documentType', documentType);
    formData.append('file', file);
    if (clinicalNotes && clinicalNotes.trim()) {
      formData.append('clinicalNotes', clinicalNotes.trim());
    }
    const { data } = await apiClient.post<DocumentDto>(
      `/medical-staff/appointments/${appointmentId}/documents`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data;
  },

  async finishAppointment(appointmentId: number): Promise<void> {
    await apiClient.post(`/medical-staff/appointments/${appointmentId}/finish`);
  },

  async getPatients(documentNumber?: string): Promise<UserSummary[]> {
    const { data } = await apiClient.get<UserSummary[]>('/medical-staff/patients', {
      params: documentNumber ? { documentNumber } : undefined,
    });
    return data;
  },

  async getPatientInformation(patientId: number, page = 0, size = 3): Promise<PatientClinicalSummaryDto> {
    const { data } = await apiClient.get<PatientClinicalSummaryDto>(`/medical-staff/patients/${patientId}`, {
      params: { page, size },
    });
    return data;
  },

  async updateClinicalProfile(
    patientId: number,
    payload: UpdateClinicalProfilePayload
  ): Promise<UserProfile> {
    const { data } = await apiClient.put<UserProfile>(
      `/medical-staff/patients/${patientId}/clinical-profile`,
      payload
    );
    return data;
  },

  async uploadPatientDocument(
    patientId: number,
    documentType: DocumentType,
    file: File
  ): Promise<DocumentDto> {
    const formData = new FormData();
    formData.append('documentType', documentType);
    formData.append('file', file);
    const { data } = await apiClient.post<DocumentDto>(
      `/medical-staff/patients/${patientId}/documents`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data;
  },

  async reviewDocument(
    documentId: number,
    clinicalStatus: ResultClinicalStatus,
    doctorComment?: string
  ): Promise<DocumentDto> {
    const { data } = await apiClient.put<DocumentDto>(
      `/medical-staff/documents/${documentId}/review`,
      { clinicalStatus, doctorComment: doctorComment || null }
    );
    return data;
  },
};
