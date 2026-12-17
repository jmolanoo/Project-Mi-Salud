package co.usco.misalud.dto.response;

import java.util.List;

public record AppointmentSummaryDto(
    AppointmentDto appointment,
    ClinicalEncounterDto encounter,
    List<OrderDto> orders,
    List<DocumentDto> documents
) {
}
