package co.usco.misalud.dto.response;

import java.util.List;

public record PatientMedicinesResponse(
    List<OrderDto> authorizedOrders,
    List<OrderDto> inDeliveryOrders,
    List<OrderDto> completedOrders
) {
}
