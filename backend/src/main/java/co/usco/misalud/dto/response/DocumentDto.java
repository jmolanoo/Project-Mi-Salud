package co.usco.misalud.dto.response;

import co.usco.misalud.domain.enums.DocumentType;
import co.usco.misalud.domain.enums.ResultClinicalStatus;

import java.time.LocalDateTime;

public record DocumentDto(
    Long id,
    String name,
    DocumentType type,
    LocalDateTime uploadDate,
    UserSummaryDto uploadBy,
    Long patientId,
    Long appointmentId,
    String clinicalNotes,
    ResultClinicalStatus clinicalStatus,
    String doctorComment,
    LocalDateTime readByPatientAt
) {
}
