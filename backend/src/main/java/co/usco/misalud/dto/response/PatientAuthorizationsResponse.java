package co.usco.misalud.dto.response;

import java.util.List;

public record PatientAuthorizationsResponse(
    List<OrderDto> authorizedOrders,
    List<OrderDto> requestingOrders,
    List<OrderDto> pendingOrders,
    List<OrderDto> completedOrders,
    List<OrderDto> rejectedOrders
) {
}
