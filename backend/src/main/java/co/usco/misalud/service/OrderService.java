package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.entity.OrderItem;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.NotificationType;
import co.usco.misalud.domain.enums.OrderStatus;
import co.usco.misalud.domain.enums.OrderType;
import co.usco.misalud.dto.request.CreateOrderRequest;
import co.usco.misalud.dto.request.OrderItemRequest;
import co.usco.misalud.dto.response.OrderDto;
import co.usco.misalud.dto.response.PatientAuthorizationsResponse;
import co.usco.misalud.dto.response.PatientMedicinesResponse;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.OrderMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.OrderRepository;
import co.usco.misalud.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final Sort SORT_CREATED_DESC = Sort.by(Sort.Direction.DESC, "createdAt");
    private static final int ORDER_VALIDITY_DAYS = 60;

    private final OrderRepository orderRepository;
    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final OrderMapper orderMapper;

    @Transactional(readOnly = true)
    public PatientAuthorizationsResponse getPatientAuthorizations(Long patientId) {
        return new PatientAuthorizationsResponse(
            findByPatientAndStatus(patientId, OrderStatus.AUTHORIZED),
            findByPatientAndStatus(patientId, OrderStatus.REQUESTING),
            findByPatientAndStatus(patientId, OrderStatus.PENDING),
            findByPatientAndStatus(patientId, OrderStatus.COMPLETED),
            findByPatientAndStatus(patientId, OrderStatus.REJECTED)
        );
    }

    @Transactional(readOnly = true)
    public PatientMedicinesResponse getPatientMedications(Long patientId) {
        return new PatientMedicinesResponse(
            findByPatientAndTypeAndStatus(patientId, OrderType.MEDICATION, OrderStatus.AUTHORIZED),
            findByPatientAndTypeAndStatus(patientId, OrderType.MEDICATION, OrderStatus.IN_DELIVERY),
            findByPatientAndTypeAndStatus(patientId, OrderType.MEDICATION, OrderStatus.COMPLETED)
        );
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getAuthorizedOrdersByType(Long patientId, OrderType orderType) {
        LocalDateTime now = LocalDateTime.now();
        return orderRepository.findByPatientIdAndOrderTypeAndStatus(patientId, orderType, OrderStatus.AUTHORIZED, SORT_CREATED_DESC)
            .stream()
            .filter(order -> order.getExpiresAt() == null || order.getExpiresAt().isAfter(now))
            .map(orderMapper::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getPendingOrdersByPatient(Long patientId) {
        return findByPatientAndStatus(patientId, OrderStatus.PENDING);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getAllPendingOrders() {
        return orderRepository.findByStatus(OrderStatus.PENDING, SORT_CREATED_DESC)
            .stream()
            .map(orderMapper::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getInDeliveryMedicationOrders() {
        return orderRepository.findByOrderTypeAndStatus(OrderType.MEDICATION, OrderStatus.IN_DELIVERY, SORT_CREATED_DESC)
            .stream()
            .map(orderMapper::toDto)
            .toList();
    }

    @Transactional
    public OrderDto createOrderForAppointment(Long doctorId, Long appointmentId, CreateOrderRequest request) {
        Appointment appointment = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));

        if (!appointment.getDoctor().getId().equals(doctorId)) {
            throw new BusinessRuleException("appointment.notAssignedToDoctor", "Appointment is not assigned to current doctor");
        }
        if (appointment.getPatient() == null) {
            throw new BusinessRuleException("appointment.noPatient", "Appointment has no patient assigned");
        }

        OrderStatus initialStatus = request.isSendDirectlyToAuthorization()
            ? OrderStatus.PENDING
            : OrderStatus.REQUESTING;

        String rawDescription = request.getDescription() != null ? request.getDescription().trim() : "";
        if (rawDescription.isEmpty() && (request.getItems() == null || request.getItems().isEmpty())) {
            throw new BusinessRuleException("validation.description.required", "Order description or items are required");
        }
        if (rawDescription.isEmpty()) {
            rawDescription = request.getItems().stream()
                .map(OrderItemRequest::getItemName)
                .collect(java.util.stream.Collectors.joining(", "));
        }

        Order order = Order.builder()
            .patient(appointment.getPatient())
            .doctor(appointment.getDoctor())
            .sourceAppointment(appointment)
            .orderType(request.getOrderType())
            .description(rawDescription)
            .status(initialStatus)
            .createdAt(LocalDateTime.now())
            .build();

        if (request.getItems() != null && !request.getItems().isEmpty()) {
            for (OrderItemRequest itemReq : request.getItems()) {
                OrderItem item = OrderItem.builder()
                    .order(order)
                    .itemName(itemReq.getItemName().trim())
                    .code(trimOrNull(itemReq.getCode()))
                    .dosage(trimOrNull(itemReq.getDosage()))
                    .route(trimOrNull(itemReq.getRoute()))
                    .frequency(trimOrNull(itemReq.getFrequency()))
                    .duration(trimOrNull(itemReq.getDuration()))
                    .quantity(itemReq.getQuantity())
                    .instructions(trimOrNull(itemReq.getInstructions()))
                    .build();
                order.getItems().add(item);
            }
        }

        return orderMapper.toDto(orderRepository.save(order));
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String t = value.trim();
        return t.isEmpty() ? null : t;
    }

    @Transactional
    public OrderDto requestAuthorization(Long patientId, Long orderId) {
        Order order = getOrderOwnedByPatient(patientId, orderId);
        if (order.getStatus() != OrderStatus.REQUESTING) {
            throw new BusinessRuleException("order.invalidStatusTransition", "Order cannot be requested in current status");
        }
        order.setStatus(OrderStatus.PENDING);
        return orderMapper.toDto(orderRepository.save(order));
    }

    @Transactional
    public OrderDto requestMedicationDelivery(Long patientId, Long orderId) {
        Order order = getOrderOwnedByPatient(patientId, orderId);
        if (order.getOrderType() != OrderType.MEDICATION || order.getStatus() != OrderStatus.AUTHORIZED) {
            throw new BusinessRuleException("order.invalidMedicationDelivery", "Medication order is not authorized for delivery");
        }
        if (order.getExpiresAt() != null && !order.getExpiresAt().isAfter(LocalDateTime.now())) {
            throw new BusinessRuleException("order.expired", "Order authorization has expired");
        }
        order.setStatus(OrderStatus.IN_DELIVERY);
        OrderDto saved = orderMapper.toDto(orderRepository.save(order));
        notificationService.notify(
            order.getPatient(),
            NotificationType.MEDICINE_IN_DELIVERY,
            "Envío de medicamentos solicitado",
            "Tu solicitud de medicamentos #" + order.getId() + " está en proceso de envío.",
            "/patient/medicines"
        );
        return saved;
    }

    @Transactional
    public OrderDto authorizeOrder(Long supportUserId, Long orderId) {
        Order order = orderRepository.findWithDetailsById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("order.notFound", "Order not found"));

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BusinessRuleException("order.notPending", "Order is not pending authorization");
        }
        User supportUser = userRepository.findById(supportUserId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Support user not found"));

        LocalDateTime now = LocalDateTime.now();
        order.setStatus(OrderStatus.AUTHORIZED);
        order.setAuthorizedAt(now);
        order.setExpiresAt(now.plusDays(ORDER_VALIDITY_DAYS));
        order.setAuthorizedBy(supportUser);
        OrderDto saved = orderMapper.toDto(orderRepository.save(order));
        notificationService.notify(
            order.getPatient(),
            NotificationType.ORDER_AUTHORIZED,
            "Orden médica autorizada",
            "La orden #" + order.getId() + " fue autorizada.",
            order.getOrderType() == OrderType.MEDICATION ? "/patient/medicines" : "/patient/authorizations"
        );
        return saved;
    }

    @Transactional
    public OrderDto rejectOrder(Long supportUserId, Long orderId, String reason) {
        Order order = orderRepository.findWithDetailsById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("order.notFound", "Order not found"));

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BusinessRuleException("order.notPending", "Order is not pending authorization");
        }
        User supportUser = userRepository.findById(supportUserId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Support user not found"));

        order.setStatus(OrderStatus.REJECTED);
        order.setRejectionReason(reason.trim());
        order.setAuthorizedAt(LocalDateTime.now());
        order.setAuthorizedBy(supportUser);
        OrderDto saved = orderMapper.toDto(orderRepository.save(order));
        notificationService.notify(
            order.getPatient(),
            NotificationType.ORDER_REJECTED,
            "Orden médica rechazada",
            "La orden #" + order.getId() + " fue rechazada. Revisa los detalles en Autorizaciones.",
            "/patient/authorizations"
        );
        return saved;
    }

    @Transactional
    public OrderDto confirmMedicationDelivery(Long supportUserId, Long orderId, String deliveryNotes) {
        Order order = orderRepository.findWithDetailsById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("order.notFound", "Order not found"));

        if (order.getOrderType() != OrderType.MEDICATION || order.getStatus() != OrderStatus.IN_DELIVERY) {
            throw new BusinessRuleException("order.invalidMedicationDelivery", "Order is not in delivery");
        }
        // Validate support user exists
        userRepository.findById(supportUserId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Support user not found"));

        order.setStatus(OrderStatus.COMPLETED);
        order.setDeliveredAt(LocalDateTime.now());
        if (deliveryNotes != null && !deliveryNotes.isBlank()) {
            order.setDeliveryNotes(deliveryNotes.trim());
        }
        OrderDto saved = orderMapper.toDto(orderRepository.save(order));
        notificationService.notify(
            order.getPatient(),
            NotificationType.MEDICINE_DELIVERED,
            "Medicamentos entregados",
            "Se confirmó la entrega de tus medicamentos de la orden #" + order.getId() + ".",
            "/patient/medicines"
        );
        return saved;
    }

    @Transactional(readOnly = true)
    public List<OrderDto> findByPatientAndStatus(Long patientId, OrderStatus status) {
        return orderRepository.findByPatientIdAndStatus(patientId, status, SORT_CREATED_DESC)
            .stream()
            .map(orderMapper::toDto)
            .toList();
    }

    private List<OrderDto> findByPatientAndTypeAndStatus(Long patientId, OrderType type, OrderStatus status) {
        return orderRepository.findByPatientIdAndOrderTypeAndStatus(patientId, type, status, SORT_CREATED_DESC)
            .stream()
            .map(orderMapper::toDto)
            .toList();
    }

    private Order getOrderOwnedByPatient(Long patientId, Long orderId) {
        Order order = orderRepository.findWithDetailsById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("order.notFound", "Order not found"));
        if (!order.getPatient().getId().equals(patientId)) {
            throw new BusinessRuleException("order.notOwnedByPatient", "Order does not belong to current patient");
        }
        return order;
    }
}
