package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.MedicalSpecialty;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record ClinicalEncounterDto(
    Long id,
    Long appointmentId,
    LocalDate appointmentDate,
    LocalTime appointmentTime,
    MedicalSpecialty specialty,
    Integer systolicBp,
    Integer diastolicBp,
    Integer heartRate,
    Integer respiratoryRate,
    Double temperature,
    Integer oxygenSaturation,
    Double weightKg,
    Double heightCm,
    Double bmi,
    String chiefComplaint,
    String currentIllness,
    String physicalExam,
    String assessment,
    String primaryDiagnosisCode,
    String primaryDiagnosisName,
    String secondaryDiagnoses,
    String treatmentPlan,
    String patientRecommendations,
    boolean finalized,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    LocalDateTime finalizedAt,
    String addendumNotes,
    UserSummaryDto doctor,
    UserSummaryDto patient
) {
}
