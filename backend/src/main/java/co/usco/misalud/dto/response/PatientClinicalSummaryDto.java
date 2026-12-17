package co.usco.misalud.dto.response;

import java.util.List;

public record PatientClinicalSummaryDto(
    UserProfileDto patient,
    List<AppointmentDto> scheduledAppointments,
    List<AppointmentDto> finishedAppointments,
    List<ClinicalEncounterDto> encounters,
    List<OrderDto> pendingOrders,
    List<OrderDto> authorizedOrders,
    List<OrderDto> requestingOrders,
    List<OrderDto> completedOrders,
    PageResponse<DocumentDto> documents
) {
}
