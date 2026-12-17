package co.usco.misalud.dto.response;

import java.time.LocalDateTime;

public record PendingOrderSlaDto(
    Long orderId,
    String orderType,
    String patientName,
    String doctorName,
    LocalDateTime createdAt,
    long waitingDays
) {
}
