import type { MedicalSpecialty, RoleName } from './common';

export interface UserSummary {
  id: number;
  firstName: string;
  lastName: string;
  documentType: string;
  documentNumber: string;
  gender: string;
  phoneNumber: string;
  email: string;
  profilePicturePath: string;
  medicalSpecialty: MedicalSpecialty | null;
  horaryStart: string | null;
  horaryEnd: string | null;
  role: RoleName;
  birthDate: string | null;
  age: number | null;
  bloodType: string | null;
  allergies: string | null;
  chronicConditions: string | null;
  insuranceRegime: string | null;
  medicalLicenseNumber: string | null;
  userActive?: boolean;
}

export interface UserProfile extends UserSummary {
  address: string;
  department: string;
  city: string;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
}

export interface UpdateClinicalProfilePayload {
  birthDate: string | null;
  bloodType: string;
  allergies: string;
  chronicConditions: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  insuranceRegime: string;
}

export interface UpdatePatientPayload {
  email: string;
  phoneNumber: string;
  address: string;
  department: string;
  city: string;
}

export interface RegisterStaffPayload {
  firstName: string;
  lastName: string;
  documentType: string;
  documentNumber: string;
  gender: string;
  phoneNumber: string;
  email: string;
  address: string;
  department: string;
  city: string;
  password: string;
  role: RoleName;
  medicalSpecialty?: MedicalSpecialty;
  horaryStart?: string;
  horaryEnd?: string;
}

export interface AssignRolePayload {
  newRole: RoleName;
  medicalSpecialty?: MedicalSpecialty;
  horaryStart?: string;
  horaryEnd?: string;
}

export interface RegisterPatientPayload {
  firstName: string;
  lastName: string;
  documentType: string;
  documentNumber: string;
  gender: string;
  phoneNumber: string;
  email: string;
  address: string;
  department: string;
  city: string;
  password?: string;
}

export interface AdminUpdateUserPayload {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  address?: string;
  department?: string;
  city?: string;
  medicalSpecialty?: MedicalSpecialty;
  horaryStart?: string;
  horaryEnd?: string;
  medicalLicenseNumber?: string;
  userActive?: boolean;
}
