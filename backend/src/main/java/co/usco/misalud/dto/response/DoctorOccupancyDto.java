package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.MedicalSpecialty;

public record DoctorOccupancyDto(
    Long doctorId,
    String doctorName,
    MedicalSpecialty specialty,
    long totalSlots,
    long bookedOrFinished,
    double occupancyPercent
) {
}
