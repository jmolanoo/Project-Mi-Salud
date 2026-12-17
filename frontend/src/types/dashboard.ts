import type { AppointmentDto } from './appointment';
import type { AppointmentPlace, MedicalSpecialty } from './common';

export type NotificationType =
  | 'APPOINTMENT_BOOKED'
  | 'APPOINTMENT_RESCHEDULED'
  | 'APPOINTMENT_CANCELED'
  | 'APPOINTMENT_REMINDER'
  | 'ORDER_AUTHORIZED'
  | 'ORDER_REJECTED'
  | 'MEDICINE_IN_DELIVERY'
  | 'MEDICINE_DELIVERED'
  | 'DOCUMENT_UPLOADED'
  | 'WAITLIST_AVAILABLE'
  | 'BLOCK_APPROVED'
  | 'BLOCK_REJECTED';

export interface NotificationDto {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  linkPath: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationCenterResponse {
  unreadCount: number;
  notifications: NotificationDto[];
}

export interface VitalsPointDto {
  date: string;
  systolicBp: number | null;
  diastolicBp: number | null;
  weightKg: number | null;
  bmi: number | null;
}

export interface PatientDashboardDto {
  nextAppointment: AppointmentDto | null;
  pendingOrdersCount: number;
  authorizedMedicationsCount: number;
  inDeliveryMedicationsCount: number;
  totalDocumentsCount: number;
  activeWaitlistCount: number;
  notifiedWaitlistCount: number;
  vitalsHistory: VitalsPointDto[];
}

export interface MedicalDashboardDto {
  todayScheduled: number;
  todayCheckedIn: number;
  todayInProgress: number;
  todayCompleted: number;
  todayNoShow: number;
  nextPatientAppointment: AppointmentDto | null;
  pendingBlocksCount: number;
  totalPatientsAttended: number;
}

export interface PendingOrderSlaDto {
  orderId: number;
  orderType: string;
  patientName: string;
  doctorName: string;
  createdAt: string;
  waitingDays: number;
}

export interface SupportDashboardDto {
  todayScheduled: number;
  todayCheckedIn: number;
  todayInProgress: number;
  todayCompleted: number;
  pendingAuthorizationsCount: number;
  overdueAuthorizationsCount: number;
  inDeliveryMedicationsCount: number;
  oldestPendingOrders: PendingOrderSlaDto[];
}

export interface ChartMetricDto {
  label: string;
  count: number;
}

export interface DoctorOccupancyDto {
  doctorId: number;
  doctorName: string;
  specialty: MedicalSpecialty | null;
  totalSlots: number;
  bookedOrFinished: number;
  occupancyPercent: number;
}

export interface AdminAnalyticsDto {
  totalPatients: number;
  totalDoctors: number;
  totalSupportStaff: number;
  activeLocations: number;
  activeSpecialties: number;
  pendingScheduleBlocks: number;
  totalAppointments: number;
  completionRatePercent: number;
  noShowRatePercent: number;
  pendingOrders: number;
  authorizedOrders: number;
  rejectedOrders: number;
  avgAuthorizationHours: number;
  appointmentsBySpecialty: ChartMetricDto[];
  appointmentsByStatus: ChartMetricDto[];
  doctorOccupancy: DoctorOccupancyDto[];
}

export interface SaveClinicLocationPayload {
  code: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  placeType: AppointmentPlace;
  active: boolean;
}

export interface UpdateSpecialtyConfigPayload {
  nameEs: string;
  nameEn: string;
  namePt: string;
  requiresOrder: boolean;
  slotDurationMinutes: number;
  telemedicineAllowed: boolean;
  defaultPlace: AppointmentPlace;
  active: boolean;
}
