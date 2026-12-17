package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.ScheduleBlockStatus;
import co.usco.misalud.domain.enums.ScheduleBlockType;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record ScheduleBlockDto(
    Long id,
    UserSummaryDto doctor,
    LocalDate startDate,
    LocalDate endDate,
    LocalTime startTime,
    LocalTime endTime,
    ScheduleBlockType blockType,
    String reason,
    ScheduleBlockStatus status,
    UserSummaryDto reviewedBy,
    LocalDateTime reviewedAt,
    String reviewNotes,
    LocalDateTime createdAt,
    long affectedScheduledCount
) {
}
