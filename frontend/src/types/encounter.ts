import type { AppointmentDto } from './appointment';
import type { MedicalSpecialty } from './common';
import type { DocumentDto } from './document';
import type { OrderDto } from './order';
import type { UserSummary } from './user';

export interface CatalogEntryDto {
  code: string;
  name: string;
  category: string;
}

export interface ClinicalEncounterDto {
  id: number;
  appointmentId: number;
  appointmentDate: string;
  appointmentTime: string;
  specialty: MedicalSpecialty | null;
  systolicBp: number | null;
  diastolicBp: number | null;
  heartRate: number | null;
  respiratoryRate: number | null;
  temperature: number | null;
  oxygenSaturation: number | null;
  weightKg: number | null;
  heightCm: number | null;
  bmi: number | null;
  chiefComplaint: string | null;
  currentIllness: string | null;
  physicalExam: string | null;
  assessment: string | null;
  primaryDiagnosisCode: string | null;
  primaryDiagnosisName: string | null;
  secondaryDiagnoses: string | null;
  treatmentPlan: string | null;
  patientRecommendations: string | null;
  finalized: boolean;
  createdAt: string;
  updatedAt: string;
  finalizedAt: string | null;
  addendumNotes: string | null;
  doctor: UserSummary;
  patient: UserSummary;
}

export interface SaveEncounterPayload {
  systolicBp: number | null;
  diastolicBp: number | null;
  heartRate: number | null;
  respiratoryRate: number | null;
  temperature: number | null;
  oxygenSaturation: number | null;
  weightKg: number | null;
  heightCm: number | null;
  chiefComplaint: string;
  currentIllness: string;
  physicalExam: string;
  assessment: string;
  primaryDiagnosisCode: string;
  primaryDiagnosisName: string;
  secondaryDiagnoses: string;
  treatmentPlan: string;
  patientRecommendations: string;
}

export interface AppointmentSummaryDto {
  appointment: AppointmentDto;
  encounter: ClinicalEncounterDto | null;
  orders: OrderDto[];
  documents: DocumentDto[];
}
