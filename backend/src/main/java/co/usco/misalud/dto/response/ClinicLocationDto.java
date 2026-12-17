package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.AppointmentPlace;

public record ClinicLocationDto(
    Long id,
    String code,
    String name,
    String address,
    String city,
    String phone,
    AppointmentPlace placeType,
    boolean active
) {
}
