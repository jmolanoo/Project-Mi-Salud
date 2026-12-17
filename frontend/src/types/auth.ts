import type { UserProfile } from './user';

export interface LoginPayload {
  documentType: string;
  documentNumber: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface RegisterStartPayload {
  documentType: string;
  documentNumber: string;
}

export interface RegisterStartResponse {
  maskedEmail: string;
  devCode: string | null;
}

export interface ValidateCodePayload {
  documentType: string;
  documentNumber: string;
  code: string;
}

export interface CompleteRegistrationPayload {
  documentType: string;
  documentNumber: string;
  code: string;
  password: string;
  confirmPassword: string;
}

export interface ResetPasswordPayload {
  documentType: string;
  documentNumber: string;
  code: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
