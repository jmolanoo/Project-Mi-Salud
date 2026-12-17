import apiClient from './apiClient';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const pdfService = {
  async downloadOrderPdf(orderId: number): Promise<void> {
    const { data } = await apiClient.get<Blob>(`/pdf/orders/${orderId}`, {
      responseType: 'blob',
    });
    triggerDownload(data, `orden-mi-salud-${orderId}.pdf`);
  },

  async downloadAppointmentSummaryPdf(appointmentId: number): Promise<void> {
    const { data } = await apiClient.get<Blob>(`/pdf/appointments/${appointmentId}/summary`, {
      responseType: 'blob',
    });
    triggerDownload(data, `resumen-clinico-${appointmentId}.pdf`);
  },

  async downloadAttendanceCertificatePdf(appointmentId: number): Promise<void> {
    const { data } = await apiClient.get<Blob>(`/pdf/appointments/${appointmentId}/certificate`, {
      responseType: 'blob',
    });
    triggerDownload(data, `certificado-asistencia-${appointmentId}.pdf`);
  },
};
