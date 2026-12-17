package co.usco.misalud.dto.response;

import java.util.List;

public record NotificationCenterResponse(
    long unreadCount,
    List<NotificationDto> notifications
) {
}
