package co.usco.misalud.dto.response;

import java.util.List;

public record AvailableAppointmentsResponse(
    boolean requiresOrder,
    List<OrderDto> authorizedOrders,
    List<AppointmentDto> appointments
) {
}
