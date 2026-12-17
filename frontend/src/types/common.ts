export type Language = 'es' | 'en' | 'pt';

export type RoleName =
  | 'ROLE_PATIENT'
  | 'ROLE_MEDICAL_STAFF'
  | 'ROLE_SUPPORT_STAFF'
  | 'ROLE_ADMIN';

export type MedicalSpecialty = 'GENERAL' | 'DENTISTRY' | 'LABORATORY' | 'SPECIALIST';

export type AppointmentPlace = 'CLINIC_CENTER' | 'DENTAL_CENTER' | 'DIAGNOSTIC_CENTER';

export type AppointmentModality = 'IN_PERSON' | 'TELEMEDICINE';

export type AppointmentStatus =
  | 'AVAILABLE'
  | 'SCHEDULED'
  | 'CHECKED_IN'
  | 'IN_PROGRESS'
  | 'FINISHED'
  | 'NO_SHOW'
  | 'CANCELED'
  | 'EXPIRED'
  | 'BLOCKED';

export type ScheduleBlockType = 'VACATION' | 'SICK_LEAVE' | 'CONFERENCE' | 'PERSONAL';

export type ScheduleBlockStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELED';

export type WaitlistStatus = 'ACTIVE' | 'NOTIFIED' | 'FULFILLED' | 'CANCELED';

export type PreferredTimeOfDay = 'ANY' | 'MORNING' | 'AFTERNOON';

export type OrderType = 'MEDICATION' | 'LAB_APPOINTMENT' | 'SPECIALIST_APPOINTMENT';

export type OrderStatus =
  | 'REQUESTING'
  | 'PENDING'
  | 'AUTHORIZED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'IN_DELIVERY'
  | 'COMPLETED';

export type DocumentType = 'LABORATORY_RESULT' | 'DIAGNOSTIC_IMAGE' | 'OTHER';

export interface PageResponse<T> {
  content: T[];
  currentPage: number;
  totalPages: number;
  totalElements: number;
  pageSize: number;
}

export interface ApiErrorResponse {
  status: number;
  code: string;
  message: string;
  timestamp: string;
  fieldErrors?: Record<string, string>;
}
