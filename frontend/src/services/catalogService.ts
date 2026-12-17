import apiClient from './apiClient';
import type { ClinicLocationDto, SpecialtyConfigDto } from '../types/appointment';

export const catalogService = {
  async getLocations(): Promise<ClinicLocationDto[]> {
    const { data } = await apiClient.get<ClinicLocationDto[]>('/catalog/locations');
    return data;
  },

  async getSpecialties(): Promise<SpecialtyConfigDto[]> {
    const { data } = await apiClient.get<SpecialtyConfigDto[]>('/catalog/specialties');
    return data;
  },
};
