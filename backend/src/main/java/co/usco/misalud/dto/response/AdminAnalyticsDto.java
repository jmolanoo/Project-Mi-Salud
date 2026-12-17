package co.usco.misalud.dto.response;

import java.util.List;

public record AdminAnalyticsDto(
    long totalPatients,
    long totalDoctors,
    long totalSupportStaff,
    long activeLocations,
    long activeSpecialties,
    long pendingScheduleBlocks,
    long totalAppointments,
    double completionRatePercent,
    double noShowRatePercent,
    long pendingOrders,
    long authorizedOrders,
    long rejectedOrders,
    double avgAuthorizationHours,
    List<ChartMetricDto> appointmentsBySpecialty,
    List<ChartMetricDto> appointmentsByStatus,
    List<DoctorOccupancyDto> doctorOccupancy
) {
}
