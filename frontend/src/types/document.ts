import type { AppointmentDto } from './appointment';
import type { DocumentType, PageResponse } from './common';
import type { ClinicalEncounterDto } from './encounter';
import type { OrderDto } from './order';
import type { UserProfile, UserSummary } from './user';

export type ResultClinicalStatus = 'UNREVIEWED' | 'NORMAL' | 'ABNORMAL' | 'CRITICAL';

export interface DocumentDto {
  id: number;
  name: string;
  type: DocumentType;
  uploadDate: string;
  uploadBy: UserSummary;
  patientId: number;
  appointmentId: number | null;
  clinicalNotes: string | null;
  clinicalStatus: ResultClinicalStatus;
  doctorComment: string | null;
  readByPatientAt: string | null;
}

export interface PatientClinicalSummaryDto {
  patient: UserProfile;
  scheduledAppointments: AppointmentDto[];
  finishedAppointments: AppointmentDto[];
  encounters: ClinicalEncounterDto[];
  pendingOrders: OrderDto[];
  authorizedOrders: OrderDto[];
  requestingOrders: OrderDto[];
  completedOrders: OrderDto[];
  documents: PageResponse<DocumentDto>;
}
