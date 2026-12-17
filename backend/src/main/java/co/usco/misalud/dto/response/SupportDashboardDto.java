package co.usco.misalud.dto.response;

import java.util.List;

public record SupportDashboardDto(
    long todayScheduled,
    long todayCheckedIn,
    long todayInProgress,
    long todayCompleted,
    long pendingAuthorizationsCount,
    long overdueAuthorizationsCount,
    long inDeliveryMedicationsCount,
    List<PendingOrderSlaDto> oldestPendingOrders
) {
}
