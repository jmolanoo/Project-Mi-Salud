package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.AppointmentPlace;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.MedicalSpecialty;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record AppointmentDto(
    Long id,
    LocalDate date,
    LocalTime time,
    AppointmentPlace place,
    AppointmentStatus status,
    MedicalSpecialty specialty,
    UserSummaryDto doctor,
    UserSummaryDto patient,
    Long orderId,
    AppointmentModality modality,
    ClinicLocationDto clinicLocation,
    LocalDateTime checkedInAt,
    LocalDateTime startedAt
) {
}
