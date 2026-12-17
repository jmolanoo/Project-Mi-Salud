import type { AppointmentDto } from '../types/appointment';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function toIcsTimestamp(dateStr: string, timeStr: string, plusMinutes = 0): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const parts = timeStr.split(':').map(Number);
  const dt = new Date(y, m - 1, d, parts[0] || 0, (parts[1] || 0) + plusMinutes, 0);
  return `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}T${pad2(dt.getHours())}${pad2(dt.getMinutes())}00`;
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function downloadAppointmentIcs(
  appointment: AppointmentDto,
  specialtyLabel: string,
  locationLabel: string,
  durationMinutes = 20
): void {
  const start = toIcsTimestamp(appointment.date, appointment.time, 0);
  const end = toIcsTimestamp(appointment.date, appointment.time, durationMinutes);
  const doctorName = `${appointment.doctor.firstName} ${appointment.doctor.lastName}`;
  const modalityLabel = appointment.modality === 'TELEMEDICINE' ? 'Telemedicina / Video' : locationLabel;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mi Salud//Portal Citas Medicas//ES',
    'BEGIN:VEVENT',
    `UID:mi-salud-appointment-${appointment.id}@misalud.local`,
    `DTSTAMP:${start}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcs(`Cita Mi Salud - ${specialtyLabel} (${doctorName})`)}`,
    `LOCATION:${escapeIcs(modalityLabel)}`,
    `DESCRIPTION:${escapeIcs(`Médico: ${doctorName} | Especialidad: ${specialtyLabel} | Sede/Modalidad: ${modalityLabel}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cita-mi-salud-${appointment.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
