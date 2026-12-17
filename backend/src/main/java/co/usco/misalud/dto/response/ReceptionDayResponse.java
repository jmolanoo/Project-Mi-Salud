package co.usco.misalud.dto.response;

import java.time.LocalDate;
import java.util.List;

public record ReceptionDayResponse(
    LocalDate date,
    List<AppointmentDto> appointments,
    long scheduledCount,
    long checkedInCount,
    long inProgressCount,
    long completedCount,
    long noShowCount
) {
}
