package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.Document;
import co.usco.misalud.domain.enums.DocumentType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DocumentRepository extends JpaRepository<Document, Long> {

    @EntityGraph(attributePaths = {"patient", "uploadBy", "appointment"})
    Optional<Document> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"patient", "uploadBy", "appointment"})
    Page<Document> findByPatientId(Long patientId, Pageable pageable);

    @EntityGraph(attributePaths = {"patient", "uploadBy", "appointment"})
    Page<Document> findByPatientIdAndType(Long patientId, DocumentType type, Pageable pageable);

    @EntityGraph(attributePaths = {"patient", "uploadBy", "appointment"})
    List<Document> findByAppointmentId(Long appointmentId, Sort sort);

    long countByPatientId(Long patientId);
}
