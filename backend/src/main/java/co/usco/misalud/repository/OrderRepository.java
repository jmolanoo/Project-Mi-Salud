package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.enums.OrderStatus;
import co.usco.misalud.domain.enums.OrderType;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    @EntityGraph(attributePaths = {"patient", "doctor", "authorizedBy", "items", "sourceAppointment"})
    Optional<Order> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"patient", "doctor", "authorizedBy", "items", "sourceAppointment"})
    List<Order> findByPatientId(Long patientId, Sort sort);

    @EntityGraph(attributePaths = {"patient", "doctor", "authorizedBy", "items", "sourceAppointment"})
    List<Order> findByPatientIdAndStatus(Long patientId, OrderStatus status, Sort sort);

    @EntityGraph(attributePaths = {"patient", "doctor", "authorizedBy", "items", "sourceAppointment"})
    List<Order> findByPatientIdAndOrderTypeAndStatus(Long patientId, OrderType orderType, OrderStatus status, Sort sort);

    @EntityGraph(attributePaths = {"patient", "doctor", "authorizedBy", "items", "sourceAppointment"})
    List<Order> findByStatus(OrderStatus status, Sort sort);

    @EntityGraph(attributePaths = {"patient", "doctor", "authorizedBy", "items", "sourceAppointment"})
    List<Order> findByOrderTypeAndStatus(OrderType orderType, OrderStatus status, Sort sort);

    @EntityGraph(attributePaths = {"patient", "doctor", "authorizedBy", "items", "sourceAppointment"})
    List<Order> findBySourceAppointmentId(Long appointmentId, Sort sort);

    long countByStatus(OrderStatus status);

    long countByPatientIdAndStatus(Long patientId, OrderStatus status);

    long countByPatientIdAndOrderTypeAndStatus(Long patientId, OrderType orderType, OrderStatus status);
}
