package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.ScheduleBlock;
import co.usco.misalud.domain.enums.ScheduleBlockStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface ScheduleBlockRepository extends JpaRepository<ScheduleBlock, Long> {

    @EntityGraph(attributePaths = {"doctor", "reviewedBy"})
    List<ScheduleBlock> findByDoctorIdOrderByCreatedAtDesc(Long doctorId);

    @EntityGraph(attributePaths = {"doctor", "reviewedBy"})
    List<ScheduleBlock> findByStatusOrderByCreatedAtDesc(ScheduleBlockStatus status);

    @EntityGraph(attributePaths = {"doctor", "reviewedBy"})
    List<ScheduleBlock> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"doctor", "reviewedBy"})
    List<ScheduleBlock> findByDoctorIdAndStatusAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
        Long doctorId,
        ScheduleBlockStatus status,
        LocalDate endDate,
        LocalDate startDate
    );

    @EntityGraph(attributePaths = {"doctor", "reviewedBy"})
    List<ScheduleBlock> findByDoctorIdAndStartDateLessThanEqualAndEndDateGreaterThanEqualOrderByStartDateAsc(
        Long doctorId,
        LocalDate endDate,
        LocalDate startDate
    );

    long countByStatus(ScheduleBlockStatus status);

    long countByDoctorIdAndStatus(Long doctorId, ScheduleBlockStatus status);
}
