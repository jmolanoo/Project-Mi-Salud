import apiClient from './apiClient';
import type { AppointmentDto, AvailableAppointmentsResponse, ReceptionDayResponse } from '../types/appointment';
import type { DocumentType, MedicalSpecialty } from '../types/common';
import type { DocumentDto, PatientClinicalSummaryDto } from '../types/document';
import type { OrderDto } from '../types/order';
import type {
  RegisterPatientPayload,
  UpdateClinicalProfilePayload,
  UpdatePatientPayload,
  UserProfile,
  UserSummary,
} from '../types/user';

export const supportStaffService = {
  async getPatients(documentNumber?: string): Promise<UserSummary[]> {
    const { data } = await apiClient.get<UserSummary[]>('/support-staff/patients', {
      params: documentNumber ? { documentNumber } : undefined,
    });
    return data;
  },

  async registerPatient(payload: RegisterPatientPayload): Promise<UserProfile> {
    const { data } = await apiClient.post<UserProfile>('/support-staff/patients', payload);
    return data;
  },

  async getPatientInformation(patientId: number, page = 0, size = 3): Promise<PatientClinicalSummaryDto> {
    const { data } = await apiClient.get<PatientClinicalSummaryDto>(`/support-staff/patients/${patientId}`, {
      params: { page, size },
    });
    return data;
  },

  async updatePatient(patientId: number, payload: UpdatePatientPayload): Promise<UserProfile> {
    const { data } = await apiClient.put<UserProfile>(`/support-staff/patients/${patientId}`, payload);
    return data;
  },

  async updateClinicalProfile(
    patientId: number,
    payload: UpdateClinicalProfilePayload
  ): Promise<UserProfile> {
    const { data } = await apiClient.put<UserProfile>(
      `/support-staff/patients/${patientId}/clinical-profile`,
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
      `/support-staff/patients/${patientId}/documents`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data;
  },

  async getAvailableAppointmentsForPatient(
    patientId: number,
    specialty: MedicalSpecialty
  ): Promise<AvailableAppointmentsResponse> {
    const { data } = await apiClient.get<AvailableAppointmentsResponse>(
      `/support-staff/patients/${patientId}/appointments/available`,
      { params: { specialty } }
    );
    return data;
  },

  async scheduleAppointmentForPatient(
    patientId: number,
    appointmentId: number,
    orderId?: number | null
  ): Promise<AppointmentDto> {
    const { data } = await apiClient.post<AppointmentDto>(
      `/support-staff/patients/${patientId}/appointments/schedule`,
      { appointmentId, orderId: orderId ?? null }
    );
    return data;
  },

  async cancelAppointmentForPatient(patientId: number, appointmentId: number): Promise<void> {
    await apiClient.post(`/support-staff/patients/${patientId}/appointments/${appointmentId}/cancel`);
  },

  async getTodayReceptionAppointments(): Promise<ReceptionDayResponse> {
    const { data } = await apiClient.get<ReceptionDayResponse>('/support-staff/appointments/today');
    return data;
  },

  async checkInAppointment(appointmentId: number): Promise<AppointmentDto> {
    const { data } = await apiClient.post<AppointmentDto>(`/support-staff/appointments/${appointmentId}/check-in`);
    return data;
  },

  async markNoShow(appointmentId: number): Promise<AppointmentDto> {
    const { data } = await apiClient.post<AppointmentDto>(`/support-staff/appointments/${appointmentId}/no-show`);
    return data;
  },

  async getPendingAuthorizations(): Promise<OrderDto[]> {
    const { data } = await apiClient.get<OrderDto[]>('/support-staff/authorizations/pending');
    return data;
  },

  async authorizeOrder(orderId: number): Promise<OrderDto> {
    const { data } = await apiClient.post<OrderDto>(`/support-staff/authorizations/${orderId}/authorize`);
    return data;
  },

  async rejectOrder(orderId: number, reason: string): Promise<OrderDto> {
    const { data } = await apiClient.post<OrderDto>(`/support-staff/authorizations/${orderId}/reject`, {
      reason,
    });
    return data;
  },

  async getInDeliveryMedications(): Promise<OrderDto[]> {
    const { data } = await apiClient.get<OrderDto[]>('/support-staff/medicines/in-delivery');
    return data;
  },

  async confirmMedicationDelivery(orderId: number, deliveryNotes?: string): Promise<OrderDto> {
    const { data } = await apiClient.post<OrderDto>(
      `/support-staff/medicines/${orderId}/confirm-delivery`,
      { deliveryNotes }
    );
    return data;
  },
};
