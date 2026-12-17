import apiClient from './apiClient';
import type { PatientClinicalSummaryDto } from '../types/document';
import type {
  CreateDelegationPayload,
  FamilyDelegationDto,
  PatientDelegationsResponse,
} from '../types/enterprise';

export const delegationService = {
  async getDelegations(): Promise<PatientDelegationsResponse> {
    const { data } = await apiClient.get<PatientDelegationsResponse>('/patient/delegations');
    return data;
  },

  async grantDelegation(payload: CreateDelegationPayload): Promise<FamilyDelegationDto> {
    const { data } = await apiClient.post<FamilyDelegationDto>('/patient/delegations', payload);
    return data;
  },

  async revokeDelegation(delegationId: number): Promise<void> {
    await apiClient.delete(`/patient/delegations/${delegationId}`);
  },

  async getDelegatedSummary(grantorId: number): Promise<PatientClinicalSummaryDto> {
    const { data } = await apiClient.get<PatientClinicalSummaryDto>(
      `/patient/delegations/${grantorId}/summary`
    );
    return data;
  },
};
