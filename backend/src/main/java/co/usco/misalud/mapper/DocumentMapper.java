package co.usco.misalud.mapper;

import co.usco.misalud.domain.entity.Document;
import co.usco.misalud.domain.enums.ResultClinicalStatus;
import co.usco.misalud.dto.response.DocumentDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DocumentMapper {

    private final UserMapper userMapper;

    public DocumentDto toDto(Document document) {
        if (document == null) {
            return null;
        }
        return new DocumentDto(
            document.getId(),
            document.getName(),
            document.getType(),
            document.getUploadDate(),
            userMapper.toSummary(document.getUploadBy()),
            document.getPatient() != null ? document.getPatient().getId() : null,
            document.getAppointment() != null ? document.getAppointment().getId() : null,
            document.getClinicalNotes(),
            document.getClinicalStatus() != null ? document.getClinicalStatus() : ResultClinicalStatus.UNREVIEWED,
            document.getDoctorComment(),
            document.getReadByPatientAt()
        );
    }
}
