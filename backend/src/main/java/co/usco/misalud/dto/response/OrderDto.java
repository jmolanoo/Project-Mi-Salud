package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.OrderStatus;
import co.usco.misalud.domain.enums.OrderType;

import java.time.LocalDateTime;
import java.util.List;

public record OrderDto(
    Long id,
    OrderType orderType,
    OrderStatus status,
    String description,
    LocalDateTime createdAt,
    LocalDateTime authorizedAt,
    LocalDateTime expiresAt,
    LocalDateTime deliveredAt,
    String rejectionReason,
    String deliveryNotes,
    Long sourceAppointmentId,
    List<OrderItemDto> items,
    UserSummaryDto doctor,
    UserSummaryDto patient,
    UserSummaryDto authorizedBy
) {
}
