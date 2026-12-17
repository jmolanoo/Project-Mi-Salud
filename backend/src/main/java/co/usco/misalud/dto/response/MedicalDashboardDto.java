package co.usco.misalud.dto.response;

public record MedicalDashboardDto(
    long todayScheduled,
    long todayCheckedIn,
    long todayInProgress,
    long todayCompleted,
    long todayNoShow,
    AppointmentDto nextPatientAppointment,
    long pendingBlocksCount,
    long totalPatientsAttended
) {
}
