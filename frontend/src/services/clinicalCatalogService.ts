import apiClient from './apiClient';
import type { CatalogEntryDto } from '../types/encounter';

export const clinicalCatalogService = {
  async searchIcd10(query = ''): Promise<CatalogEntryDto[]> {
    const { data } = await apiClient.get<CatalogEntryDto[]>('/clinical/catalog/icd10', {
      params: query.trim() ? { q: query.trim() } : undefined,
    });
    return data;
  },

  async searchCups(query = ''): Promise<CatalogEntryDto[]> {
    const { data } = await apiClient.get<CatalogEntryDto[]>('/clinical/catalog/cups', {
      params: query.trim() ? { q: query.trim() } : undefined,
    });
    return data;
  },
};
