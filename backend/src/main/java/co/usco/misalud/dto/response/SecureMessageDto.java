package co.usco.misalud.dto.response;

import java.time.LocalDateTime;

public record SecureMessageDto(
    Long id,
    Long threadId,
    UserSummaryDto sender,
    String body,
    LocalDateTime createdAt
) {
}
