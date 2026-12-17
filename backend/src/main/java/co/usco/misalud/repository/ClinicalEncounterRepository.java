package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.ClinicalEncounter;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClinicalEncounterRepository extends JpaRepository<ClinicalEncounter, Long> {

    @EntityGraph(attributePaths = {"appointment", "doctor", "patient"})
    Optional<ClinicalEncounter> findByAppointmentId(Long appointmentId);

    @EntityGraph(attributePaths = {"appointment", "doctor", "patient"})
    List<ClinicalEncounter> findByPatientIdAndFinalizedTrueOrderByFinalizedAtDesc(Long patientId);
}
