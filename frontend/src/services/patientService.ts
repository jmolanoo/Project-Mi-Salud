import apiClient from './apiClient';
import type {
  AppointmentDto,
  AvailableAppointmentsResponse,
  CreateWaitlistPayload,
  PatientAppointmentsResponse,
  WaitlistEntryDto,
} from '../types/appointment';
import type { AppointmentModality, DocumentType, MedicalSpecialty, PageResponse } from '../types/common';
import type { DocumentDto, PatientClinicalSummaryDto } from '../types/document';
import type { AppointmentSummaryDto } from '../types/encounter';
import type {
  OrderDto,
  PatientAuthorizationsResponse,
  PatientMedicinesResponse,
} from '../types/order';

export const patientService = {
  async getAppointments(): Promise<PatientAppointmentsResponse> {
    const { data } = await apiClient.get<PatientAppointmentsResponse>('/patient/appointments');
    return data;
  },

  async getAppointmentSummary(appointmentId: number): Promise<AppointmentSummaryDto> {
    const { data } = await apiClient.get<AppointmentSummaryDto>(
      `/patient/appointments/${appointmentId}/summary`
    );
    return data;
  },

  async getAvailableAppointments(
    specialty: MedicalSpecialty,
    clinicLocationId?: number | null
  ): Promise<AvailableAppointmentsResponse> {
    const { data } = await apiClient.get<AvailableAppointmentsResponse>('/patient/appointments/available', {
      params: {
        specialty,
        ...(clinicLocationId ? { clinicLocationId } : {}),
      },
    });
    return data;
  },

  async scheduleAppointment(
    appointmentId: number,
    orderId?: number | null,
    modality: AppointmentModality = 'IN_PERSON',
    clinicLocationId?: number | null
  ): Promise<AppointmentDto> {
    const { data } = await apiClient.post<AppointmentDto>('/patient/appointments/schedule', {
      appointmentId,
      orderId: orderId ?? null,
      modality,
      clinicLocationId: clinicLocationId ?? null,
    });
    return data;
  },

  async cancelAppointment(appointmentId: number): Promise<void> {
    await apiClient.post(`/patient/appointments/${appointmentId}/cancel`);
  },

  async getRescheduleOptions(appointmentId: number): Promise<AppointmentDto[]> {
    const { data } = await apiClient.get<AppointmentDto[]>(
      `/patient/appointments/${appointmentId}/reschedule-options`
    );
    return data;
  },

  async rescheduleAppointment(appointmentId: number, newAppointmentId: number): Promise<AppointmentDto> {
    const { data } = await apiClient.post<AppointmentDto>(
      `/patient/appointments/${appointmentId}/reschedule`,
      { newAppointmentId }
    );
    return data;
  },

  async getAuthorizations(): Promise<PatientAuthorizationsResponse> {
    const { data } = await apiClient.get<PatientAuthorizationsResponse>('/patient/authorizations');
    return data;
  },

  async requestAuthorization(orderId: number): Promise<OrderDto> {
    const { data } = await apiClient.post<OrderDto>(`/patient/authorizations/${orderId}/request`);
    return data;
  },

  async getDocuments(type?: DocumentType | '', page = 0, size = 9): Promise<PageResponse<DocumentDto>> {
    const { data } = await apiClient.get<PageResponse<DocumentDto>>('/patient/documents', {
      params: {
        ...(type ? { type } : {}),
        page,
        size,
      },
    });
    return data;
  },

  async getHistory(page = 0, size = 3): Promise<PatientClinicalSummaryDto> {
    const { data } = await apiClient.get<PatientClinicalSummaryDto>('/patient/history', {
      params: { page, size },
    });
    return data;
  },

  async getMedicines(): Promise<PatientMedicinesResponse> {
    const { data } = await apiClient.get<PatientMedicinesResponse>('/patient/medicines');
    return data;
  },

  async requestMedicineDelivery(orderId: number): Promise<OrderDto> {
    const { data } = await apiClient.post<OrderDto>(`/patient/medicines/${orderId}/request-delivery`);
    return data;
  },

  async getWaitlist(): Promise<WaitlistEntryDto[]> {
    const { data } = await apiClient.get<WaitlistEntryDto[]>('/patient/waitlist');
    return data;
  },

  async joinWaitlist(payload: CreateWaitlistPayload): Promise<WaitlistEntryDto> {
    const { data } = await apiClient.post<WaitlistEntryDto>('/patient/waitlist', payload);
    return data;
  },

  async cancelWaitlist(waitlistId: number): Promise<void> {
    await apiClient.delete(`/patient/waitlist/${waitlistId}`);
  },

  async markDocumentRead(documentId: number): Promise<DocumentDto> {
    const { data } = await apiClient.post<DocumentDto>(`/patient/documents/${documentId}/read`);
    return data;
  },
};
