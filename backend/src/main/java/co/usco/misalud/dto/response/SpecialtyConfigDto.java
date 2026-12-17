package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.AppointmentPlace;
import co.usco.misalud.domain.enums.MedicalSpecialty;

public record SpecialtyConfigDto(
    Long id,
    MedicalSpecialty code,
    String nameEs,
    String nameEn,
    String namePt,
    boolean requiresOrder,
    int slotDurationMinutes,
    boolean telemedicineAllowed,
    AppointmentPlace defaultPlace,
    boolean active
) {
}
