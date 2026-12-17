package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.Document;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.DocumentType;
import co.usco.misalud.domain.enums.NotificationType;
import co.usco.misalud.domain.enums.ResultClinicalStatus;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.dto.request.ReviewDocumentRequest;
import co.usco.misalud.dto.response.DocumentDto;
import co.usco.misalud.dto.response.PageResponse;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.DocumentMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.DocumentRepository;
import co.usco.misalud.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final AppointmentRepository appointmentRepository;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;
    private final DocumentMapper documentMapper;

    @Transactional
    public DocumentDto uploadDocumentForPatient(
        Long uploaderId,
        Long patientId,
        DocumentType documentType,
        MultipartFile file
    ) {
        User uploader = userRepository.findById(uploaderId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Uploader not found"));
        User patient = userRepository.findById(patientId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Patient not found"));

        FileStorageService.StoredFile stored = fileStorageService.storeDocument(file);
        Document document = Document.builder()
            .name(stored.originalName())
            .path(stored.storedName())
            .type(documentType)
            .patient(patient)
            .uploadBy(uploader)
            .build();

        Document saved = documentRepository.save(document);
        notificationService.notify(
            patient,
            NotificationType.DOCUMENT_UPLOADED,
            "Nuevo documento disponible",
            "Se cargó un nuevo resultado o documento clínico a tu historial.",
            "/patient/results"
        );
        return documentMapper.toDto(saved);
    }

    @Transactional
    public DocumentDto uploadDocumentForAppointment(
        Long doctorId,
        Long appointmentId,
        DocumentType documentType,
        MultipartFile file,
        String clinicalNotes
    ) {
        Appointment appointment = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));
        if (!appointment.getDoctor().getId().equals(doctorId)) {
            throw new BusinessRuleException("appointment.notAssignedToDoctor", "Appointment is not assigned to current doctor");
        }
        if (appointment.getPatient() == null) {
            throw new BusinessRuleException("appointment.noPatient", "Appointment has no patient assigned");
        }
        User uploader = userRepository.findById(doctorId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Uploader not found"));

        FileStorageService.StoredFile stored = fileStorageService.storeDocument(file);
        Document document = Document.builder()
            .name(stored.originalName())
            .path(stored.storedName())
            .type(documentType)
            .patient(appointment.getPatient())
            .uploadBy(uploader)
            .appointment(appointment)
            .clinicalNotes(clinicalNotes != null && !clinicalNotes.isBlank() ? clinicalNotes.trim() : null)
            .build();

        Document saved = documentRepository.save(document);
        notificationService.notify(
            appointment.getPatient(),
            NotificationType.DOCUMENT_UPLOADED,
            "Nuevo documento disponible",
            "Se cargó un nuevo documento asociado a tu consulta médica.",
            "/patient/results"
        );
        return documentMapper.toDto(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<DocumentDto> getPatientDocuments(Long patientId, DocumentType type, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        PageRequest pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "uploadDate"));

        Page<Document> documentPage = (type == null)
            ? documentRepository.findByPatientId(patientId, pageable)
            : documentRepository.findByPatientIdAndType(patientId, type, pageable);

        return new PageResponse<>(
            documentPage.getContent().stream().map(documentMapper::toDto).toList(),
            documentPage.getNumber(),
            documentPage.getTotalPages(),
            documentPage.getTotalElements(),
            documentPage.getSize()
        );
    }

    @Transactional
    public DocumentDto reviewDocument(Long doctorId, Long documentId, ReviewDocumentRequest request) {
        Document document = documentRepository.findWithDetailsById(documentId)
            .orElseThrow(() -> new ResourceNotFoundException("document.notFound", "Document not found"));
        document.setClinicalStatus(request.getClinicalStatus());
        document.setDoctorComment(
            request.getDoctorComment() != null && !request.getDoctorComment().isBlank()
                ? request.getDoctorComment().trim()
                : null
        );
        Document saved = documentRepository.save(document);
        notificationService.notify(
            document.getPatient(),
            NotificationType.RESULT_REVIEWED,
            "Resultado evaluado por médico",
            "Tu documento '" + document.getName() + "' fue clasificado como " + request.getClinicalStatus() + ".",
            "/patient/results"
        );
        return documentMapper.toDto(saved);
    }

    @Transactional
    public DocumentDto markReadByPatient(Long patientId, Long documentId) {
        Document document = documentRepository.findWithDetailsById(documentId)
            .orElseThrow(() -> new ResourceNotFoundException("document.notFound", "Document not found"));
        if (!document.getPatient().getId().equals(patientId)) {
            throw new BusinessRuleException("document.forbidden", "Document does not belong to current patient");
        }
        if (document.getReadByPatientAt() == null) {
            document.setReadByPatientAt(LocalDateTime.now());
            document = documentRepository.save(document);
        }
        return documentMapper.toDto(document);
    }

    @Transactional
    public DocumentDownload loadDocumentForDownload(Long requesterId, RoleName requesterRole, Long documentId) {
        Document document = documentRepository.findWithDetailsById(documentId)
            .orElseThrow(() -> new ResourceNotFoundException("document.notFound", "Document not found"));

        if (requesterRole == RoleName.ROLE_PATIENT) {
            if (!document.getPatient().getId().equals(requesterId)) {
                throw new BusinessRuleException("document.forbidden", "Document does not belong to current patient");
            }
            if (document.getReadByPatientAt() == null) {
                document.setReadByPatientAt(LocalDateTime.now());
                documentRepository.save(document);
            }
        }

        Resource resource = fileStorageService.loadDocumentAsResource(document.getPath());
        return new DocumentDownload(document.getName(), resource);
    }

    public record DocumentDownload(String filename, Resource resource) {
    }
}
