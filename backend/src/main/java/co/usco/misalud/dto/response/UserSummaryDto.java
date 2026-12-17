package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.RoleName;

import java.time.LocalDate;
import java.time.LocalTime;

public record UserSummaryDto(
    Long id,
    String firstName,
    String lastName,
    String documentType,
    String documentNumber,
    String gender,
    String phoneNumber,
    String email,
    String profilePicturePath,
    MedicalSpecialty medicalSpecialty,
    LocalTime horaryStart,
    LocalTime horaryEnd,
    RoleName role,
    LocalDate birthDate,
    Integer age,
    String bloodType,
    String allergies,
    String chronicConditions,
    String insuranceRegime,
    String medicalLicenseNumber,
    boolean userActive
) {
}
