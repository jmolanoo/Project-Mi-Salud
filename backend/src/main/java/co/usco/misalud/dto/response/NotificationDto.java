package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.NotificationType;

import java.time.LocalDateTime;

public record NotificationDto(
    Long id,
    NotificationType type,
    String title,
    String message,
    String linkPath,
    boolean read,
    LocalDateTime createdAt
) {
}
