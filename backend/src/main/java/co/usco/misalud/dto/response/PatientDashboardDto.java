package co.usco.misalud.dto.response;

import java.util.List;

public record PatientDashboardDto(
    AppointmentDto nextAppointment,
    long pendingOrdersCount,
    long authorizedMedicationsCount,
    long inDeliveryMedicationsCount,
    long totalDocumentsCount,
    long activeWaitlistCount,
    long notifiedWaitlistCount,
    List<VitalsPointDto> vitalsHistory
) {
}
