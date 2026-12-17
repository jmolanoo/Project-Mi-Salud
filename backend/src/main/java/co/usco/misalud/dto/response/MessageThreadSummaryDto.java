package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.MessageCategory;
import co.usco.misalud.domain.enums.MessageThreadStatus;

import java.time.LocalDateTime;

public record MessageThreadSummaryDto(
    Long id,
    UserSummaryDto patient,
    UserSummaryDto assignedStaff,
    MessageCategory category,
    String subject,
    MessageThreadStatus status,
    int estimatedResponseHours,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    long messageCount
) {
}
