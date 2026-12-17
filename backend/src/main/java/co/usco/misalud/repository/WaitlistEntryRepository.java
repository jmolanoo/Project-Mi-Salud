package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.WaitlistEntry;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.WaitlistStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WaitlistEntryRepository extends JpaRepository<WaitlistEntry, Long> {

    @EntityGraph(attributePaths = {"patient"})
    List<WaitlistEntry> findByPatientIdOrderByCreatedAtDesc(Long patientId);

    boolean existsByPatientIdAndSpecialtyAndStatusIn(
        Long patientId,
        MedicalSpecialty specialty,
        List<WaitlistStatus> statuses
    );

    @EntityGraph(attributePaths = {"patient"})
    List<WaitlistEntry> findByPatientIdAndSpecialtyAndStatusIn(
        Long patientId,
        MedicalSpecialty specialty,
        List<WaitlistStatus> statuses
    );

    @EntityGraph(attributePaths = {"patient"})
    Optional<WaitlistEntry> findFirstBySpecialtyAndStatusOrderByCreatedAtAsc(
        MedicalSpecialty specialty,
        WaitlistStatus status
    );

    long countByPatientIdAndStatus(Long patientId, WaitlistStatus status);
}
