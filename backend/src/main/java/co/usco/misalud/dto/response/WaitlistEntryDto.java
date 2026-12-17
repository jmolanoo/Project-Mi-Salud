package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.PreferredTimeOfDay;
import co.usco.misalud.domain.enums.WaitlistStatus;

import java.time.LocalDateTime;

public record WaitlistEntryDto(
    Long id,
    UserSummaryDto patient,
    MedicalSpecialty specialty,
    AppointmentModality preferredModality,
    PreferredTimeOfDay preferredTimeOfDay,
    String notes,
    WaitlistStatus status,
    Long notifiedAppointmentId,
    LocalDateTime createdAt,
    LocalDateTime notifiedAt
) {
}
