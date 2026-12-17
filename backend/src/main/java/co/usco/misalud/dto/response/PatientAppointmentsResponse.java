package co.usco.misalud.dto.response;

import java.util.List;

public record PatientAppointmentsResponse(
    List<AppointmentDto> scheduledAppointments,
    List<AppointmentDto> finishedAppointments
) {
}
