package co.usco.misalud.dto.response;

import java.time.LocalDate;

public record VitalsPointDto(
    LocalDate date,
    Integer systolicBp,
    Integer diastolicBp,
    Double weightKg,
    Double bmi
) {
}
