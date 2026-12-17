import apiClient from './apiClient';

export const documentService = {
  async fetchDocumentBlob(documentId: number): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(`/documents/${documentId}/download`, {
      responseType: 'blob',
    });
    return data;
  },

  async openDocumentInNewTab(documentId: number): Promise<void> {
    const blob = await this.fetchDocumentBlob(documentId);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },
};
