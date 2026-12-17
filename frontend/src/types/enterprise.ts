import type { PageResponse } from './common';
import type { UserSummary } from './user';

export interface AuditLogDto {
  id: number;
  userId: number | null;
  userFullName: string | null;
  role: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  httpMethod: string;
  requestPath: string;
  ipAddress: string | null;
  httpStatus: number;
  timestamp: string;
}

export type AuditLogPageResponse = PageResponse<AuditLogDto>;

export interface FamilyDelegationDto {
  id: number;
  grantor: UserSummary;
  delegate: UserSummary;
  relationship: string;
  active: boolean;
  createdAt: string;
}

export interface PatientDelegationsResponse {
  grantedToOthers: FamilyDelegationDto[];
  delegatedToMe: FamilyDelegationDto[];
}

export interface CreateDelegationPayload {
  documentType: string;
  documentNumber: string;
  relationship: string;
}

export type MessageCategory =
  | 'CLINICAL_QUESTION'
  | 'AUTHORIZATION_INQUIRY'
  | 'ADMINISTRATIVE_SUPPORT';

export type MessageThreadStatus = 'OPEN' | 'ANSWERED' | 'CLOSED';

export interface SecureMessageDto {
  id: number;
  threadId: number;
  sender: UserSummary;
  body: string;
  createdAt: string;
}

export interface MessageThreadSummaryDto {
  id: number;
  patient: UserSummary;
  assignedStaff: UserSummary | null;
  category: MessageCategory;
  subject: string;
  status: MessageThreadStatus;
  estimatedResponseHours: number;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

export interface MessageThreadDetailDto {
  thread: MessageThreadSummaryDto;
  messages: SecureMessageDto[];
}

export interface CreateMessageThreadPayload {
  category: MessageCategory;
  assignedStaffId?: number | null;
  subject: string;
  body: string;
}
