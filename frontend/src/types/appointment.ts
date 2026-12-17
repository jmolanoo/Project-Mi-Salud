import type {
  AppointmentModality,
  AppointmentPlace,
  AppointmentStatus,
  MedicalSpecialty,
  PreferredTimeOfDay,
  ScheduleBlockStatus,
  ScheduleBlockType,
  WaitlistStatus,
} from './common';
import type { OrderDto } from './order';
import type { UserSummary } from './user';

export interface ClinicLocationDto {
  id: number;
  code: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  placeType: AppointmentPlace;
  active: boolean;
}

export interface SpecialtyConfigDto {
  id: number;
  code: MedicalSpecialty;
  nameEs: string;
  nameEn: string;
  namePt: string;
  requiresOrder: boolean;
  slotDurationMinutes: number;
  telemedicineAllowed: boolean;
  defaultPlace: AppointmentPlace;
  active: boolean;
}

export interface AppointmentDto {
  id: number;
  date: string;
  time: string;
  place: AppointmentPlace;
  status: AppointmentStatus;
  specialty: MedicalSpecialty | null;
  doctor: UserSummary;
  patient: UserSummary | null;
  orderId: number | null;
  modality: AppointmentModality;
  clinicLocation: ClinicLocationDto | null;
  checkedInAt: string | null;
  startedAt: string | null;
}

export interface PatientAppointmentsResponse {
  scheduledAppointments: AppointmentDto[];
  finishedAppointments: AppointmentDto[];
}

export interface AvailableAppointmentsResponse {
  requiresOrder: boolean;
  authorizedOrders: OrderDto[];
  appointments: AppointmentDto[];
}

export interface DayAppointmentsResponse {
  appointments: AppointmentDto[];
  scheduledCount: number;
  completedCount: number;
  checkedInCount: number;
  inProgressCount: number;
  noShowCount: number;
}

export interface ScheduleBlockDto {
  id: number;
  doctor: UserSummary;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  blockType: ScheduleBlockType;
  reason: string;
  status: ScheduleBlockStatus;
  reviewedBy: UserSummary | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  createdAt: string;
  affectedScheduledCount: number;
}

export interface CreateScheduleBlockPayload {
  startDate: string;
  endDate: string;
  startTime?: string | null;
  endTime?: string | null;
  blockType: ScheduleBlockType;
  reason: string;
}

export interface WaitlistEntryDto {
  id: number;
  patient: UserSummary;
  specialty: MedicalSpecialty;
  preferredModality: AppointmentModality;
  preferredTimeOfDay: PreferredTimeOfDay;
  notes: string | null;
  status: WaitlistStatus;
  notifiedAppointmentId: number | null;
  createdAt: string;
  notifiedAt: string | null;
}

export interface CreateWaitlistPayload {
  specialty: MedicalSpecialty;
  preferredModality: AppointmentModality;
  preferredTimeOfDay: PreferredTimeOfDay;
  notes?: string;
}

export interface DoctorCalendarResponse {
  startDate: string;
  endDate: string;
  appointments: AppointmentDto[];
  blocks: ScheduleBlockDto[];
}

export interface ReceptionDayResponse {
  date: string;
  appointments: AppointmentDto[];
  scheduledCount: number;
  checkedInCount: number;
  inProgressCount: number;
  completedCount: number;
  noShowCount: number;
}
