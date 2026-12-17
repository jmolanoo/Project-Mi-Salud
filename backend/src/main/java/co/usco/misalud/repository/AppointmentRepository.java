package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    @EntityGraph(attributePaths = {"doctor", "patient", "order", "clinicLocation"})
    Optional<Appointment> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"doctor", "patient", "clinicLocation"})
    List<Appointment> findByStatusAndPatientId(AppointmentStatus status, Long patientId, Sort sort);

    @EntityGraph(attributePaths = {"doctor", "patient", "clinicLocation"})
    List<Appointment> findByStatusInAndPatientId(List<AppointmentStatus> statuses, Long patientId, Sort sort);

    @EntityGraph(attributePaths = {"doctor", "clinicLocation"})
    @Query("""
        SELECT a FROM Appointment a
        WHERE a.doctor.medicalSpecialty = :specialty
          AND a.status = 'AVAILABLE'
          AND (a.date > :today OR (a.date = :today AND a.time >= :minTimeToday))
        ORDER BY a.date ASC, a.time ASC
    """)
    List<Appointment> findFutureAvailableBySpecialty(
        @Param("specialty") MedicalSpecialty specialty,
        @Param("today") LocalDate today,
        @Param("minTimeToday") LocalTime minTimeToday
    );

    @Modifying
    @Query("UPDATE Appointment a SET a.version = 0L WHERE a.version IS NULL")
    int backfillNullVersions();

    @Modifying
    @Query("""
        UPDATE Appointment a
        SET a.status = 'EXPIRED'
        WHERE a.status = 'AVAILABLE'
          AND (a.date < :today OR (a.date = :today AND a.time < :now))
    """)
    int expirePastAvailableSlots(@Param("today") LocalDate today, @Param("now") LocalTime now);

    boolean existsByPatientIdAndDoctorMedicalSpecialtyAndStatus(
        Long patientId,
        MedicalSpecialty medicalSpecialty,
        AppointmentStatus status
    );

    boolean existsByPatientIdAndDoctorMedicalSpecialtyAndStatusIn(
        Long patientId,
        MedicalSpecialty medicalSpecialty,
        List<AppointmentStatus> statuses
    );

    boolean existsByDoctorAndDateAndTime(User doctor, LocalDate date, LocalTime time);

    @Query("SELECT a.time FROM Appointment a WHERE a.doctor.id = :doctorId AND a.date = :date")
    List<LocalTime> findExistingTimesByDoctorIdAndDate(@Param("doctorId") Long doctorId, @Param("date") LocalDate date);

    @EntityGraph(attributePaths = {"doctor", "patient", "clinicLocation"})
    List<Appointment> findByStatusAndDoctorIdAndDate(
        AppointmentStatus status,
        Long doctorId,
        LocalDate date,
        Sort sort
    );

    @EntityGraph(attributePaths = {"doctor", "patient", "clinicLocation"})
    List<Appointment> findByDoctorIdAndDateAndStatusIn(
        Long doctorId,
        LocalDate date,
        List<AppointmentStatus> statuses,
        Sort sort
    );

    @EntityGraph(attributePaths = {"doctor", "patient", "clinicLocation"})
    List<Appointment> findByDateAndStatusIn(
        LocalDate date,
        List<AppointmentStatus> statuses,
        Sort sort
    );

    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<Appointment> findByDateAndStatus(LocalDate date, AppointmentStatus status);

    @EntityGraph(attributePaths = {"doctor", "patient", "clinicLocation"})
    List<Appointment> findByDoctorIdAndDateBetweenAndStatusIn(
        Long doctorId,
        LocalDate startDate,
        LocalDate endDate,
        List<AppointmentStatus> statuses,
        Sort sort
    );

    long countByStatusAndDoctorIdAndDate(AppointmentStatus status, Long doctorId, LocalDate date);

    long countByDoctorIdAndDateBetweenAndStatusIn(
        Long doctorId,
        LocalDate startDate,
        LocalDate endDate,
        List<AppointmentStatus> statuses
    );

    @EntityGraph(attributePaths = {"doctor", "patient", "clinicLocation"})
    List<Appointment> findByStatusAndDoctorIdAndDateNot(
        AppointmentStatus status,
        Long doctorId,
        LocalDate date,
        Sort sort
    );

    @EntityGraph(attributePaths = {"doctor", "patient", "clinicLocation"})
    List<Appointment> findByDoctorIdAndDateAfterAndStatusIn(
        Long doctorId,
        LocalDate date,
        List<AppointmentStatus> statuses,
        Sort sort
    );

    @EntityGraph(attributePaths = {"clinicLocation"})
    List<Appointment> findByModalityIsNull();

    @Query("SELECT DISTINCT a.patient FROM Appointment a WHERE a.doctor.id = :doctorId AND a.patient IS NOT NULL")
    List<User> findDistinctPatientsByDoctorId(@Param("doctorId") Long doctorId);

    @Query("""
        SELECT DISTINCT a.patient FROM Appointment a
        WHERE a.doctor.id = :doctorId
          AND a.patient IS NOT NULL
          AND (
            LOWER(a.patient.documentNumber) LIKE LOWER(CONCAT('%', :documentNumber, '%'))
            OR LOWER(a.patient.firstName) LIKE LOWER(CONCAT('%', :documentNumber, '%'))
            OR LOWER(a.patient.lastName) LIKE LOWER(CONCAT('%', :documentNumber, '%'))
            OR LOWER(CONCAT(a.patient.firstName, ' ', a.patient.lastName)) LIKE LOWER(CONCAT('%', :documentNumber, '%'))
          )
    """)
    List<User> findDistinctPatientsByDoctorIdAndDocumentNumber(
        @Param("doctorId") Long doctorId,
        @Param("documentNumber") String documentNumber
    );

    @Query("SELECT a.status, COUNT(a) FROM Appointment a GROUP BY a.status")
    List<Object[]> countGroupedByStatus();

    @Query("""
        SELECT a.doctor.medicalSpecialty, COUNT(a)
        FROM Appointment a
        WHERE a.status IN ('SCHEDULED', 'CHECKED_IN', 'IN_PROGRESS', 'FINISHED', 'NO_SHOW')
        GROUP BY a.doctor.medicalSpecialty
    """)
    List<Object[]> countBookedGroupedBySpecialty();

    @Query("""
        SELECT a.doctor.id, a.doctor.firstName, a.doctor.lastName, a.doctor.medicalSpecialty,
               COUNT(a),
               SUM(CASE WHEN a.status IN ('SCHEDULED', 'CHECKED_IN', 'IN_PROGRESS', 'FINISHED', 'NO_SHOW') THEN 1 ELSE 0 END)
        FROM Appointment a
        WHERE a.status <> 'EXPIRED'
        GROUP BY a.doctor.id, a.doctor.firstName, a.doctor.lastName, a.doctor.medicalSpecialty
    """)
    List<Object[]> computeDoctorOccupancyMetrics();
}
