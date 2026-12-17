import apiClient from './apiClient';

export const fhirService = {
  async downloadAppointmentBundle(appointmentId: number): Promise<void> {
    const { data } = await apiClient.get<Record<string, unknown>>(
      `/fhir/appointments/${appointmentId}/bundle`
    );
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/fhir+json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fhir-bundle-cita-${appointmentId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};
