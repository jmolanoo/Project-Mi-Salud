package co.usco.misalud.dto.response;

import java.util.List;

public record DayAppointmentsResponse(
    List<AppointmentDto> appointments,
    long scheduledCount,
    long completedCount,
    long checkedInCount,
    long inProgressCount,
    long noShowCount
) {
}
