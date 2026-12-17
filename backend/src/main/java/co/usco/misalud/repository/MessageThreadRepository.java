package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.MessageThread;
import co.usco.misalud.domain.enums.MessageCategory;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MessageThreadRepository extends JpaRepository<MessageThread, Long> {

    @EntityGraph(attributePaths = {"patient", "assignedStaff"})
    Optional<MessageThread> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"patient", "assignedStaff"})
    List<MessageThread> findByPatientIdOrderByUpdatedAtDesc(Long patientId);

    @EntityGraph(attributePaths = {"patient", "assignedStaff"})
    List<MessageThread> findByAssignedStaffIdOrderByUpdatedAtDesc(Long staffId);

    @EntityGraph(attributePaths = {"patient", "assignedStaff"})
    List<MessageThread> findByCategoryInOrderByUpdatedAtDesc(List<MessageCategory> categories);

    @EntityGraph(attributePaths = {"patient", "assignedStaff"})
    List<MessageThread> findAllByOrderByUpdatedAtDesc();
}
