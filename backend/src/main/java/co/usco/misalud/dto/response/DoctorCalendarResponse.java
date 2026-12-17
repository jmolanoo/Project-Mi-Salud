package co.usco.misalud.dto.response;

import java.time.LocalDate;
import java.util.List;

public record DoctorCalendarResponse(
    LocalDate startDate,
    LocalDate endDate,
    List<AppointmentDto> appointments,
    List<ScheduleBlockDto> blocks
) {
}
