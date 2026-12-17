package co.usco.misalud;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.OrderStatus;
import co.usco.misalud.domain.enums.OrderType;
import co.usco.misalud.dto.request.CreateOrderRequest;
import co.usco.misalud.dto.request.OrderItemRequest;
import co.usco.misalud.dto.response.OrderDto;
import co.usco.misalud.mapper.OrderMapper;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.OrderRepository;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.service.NotificationService;
import co.usco.misalud.service.OrderService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private AppointmentRepository appointmentRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private NotificationService notificationService;

    private final UserMapper userMapper = new UserMapper();
    @Spy
    private OrderMapper orderMapper = new OrderMapper(userMapper);

    @InjectMocks
    private OrderService orderService;

    @Test
    void authorizeOrder_pendingOrder_setsAuthorizedByExpirationAndTimestamp() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).firstName("Jorge").lastName("Ramirez").build();
        User support = User.builder().id(5L).firstName("Maria").lastName("Lopez").build();
        Order order = Order.builder()
            .id(4L).patient(patient).doctor(doctor)
            .orderType(OrderType.LAB_APPOINTMENT).status(OrderStatus.PENDING)
            .description("Lab exams").createdAt(LocalDateTime.now()).build();

        when(orderRepository.findWithDetailsById(4L)).thenReturn(Optional.of(order));
        when(userRepository.findById(5L)).thenReturn(Optional.of(support));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderDto result = orderService.authorizeOrder(5L, 4L);

        assertThat(result.status()).isEqualTo(OrderStatus.AUTHORIZED);
        assertThat(result.authorizedBy().id()).isEqualTo(5L);
        assertThat(result.authorizedAt()).isNotNull();
        assertThat(result.expiresAt()).isAfter(LocalDateTime.now());
    }

    @Test
    void rejectOrder_pendingOrder_setsRejectedAndReason() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).firstName("Jorge").lastName("Ramirez").build();
        User support = User.builder().id(5L).firstName("Maria").lastName("Lopez").build();
        Order order = Order.builder()
            .id(8L).patient(patient).doctor(doctor)
            .orderType(OrderType.SPECIALIST_APPOINTMENT).status(OrderStatus.PENDING)
            .description("Specialist").createdAt(LocalDateTime.now()).build();

        when(orderRepository.findWithDetailsById(8L)).thenReturn(Optional.of(order));
        when(userRepository.findById(5L)).thenReturn(Optional.of(support));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderDto result = orderService.rejectOrder(5L, 8L, "Falta soporte clínico");

        assertThat(result.status()).isEqualTo(OrderStatus.REJECTED);
        assertThat(result.rejectionReason()).isEqualTo("Falta soporte clínico");
    }

    @Test
    void confirmMedicationDelivery_inDeliveryOrder_marksCompleted() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).firstName("Jorge").lastName("Ramirez").build();
        User support = User.builder().id(5L).firstName("Maria").lastName("Lopez").build();
        Order order = Order.builder()
            .id(9L).patient(patient).doctor(doctor)
            .orderType(OrderType.MEDICATION).status(OrderStatus.IN_DELIVERY)
            .description("Metformina").createdAt(LocalDateTime.now()).build();

        when(orderRepository.findWithDetailsById(9L)).thenReturn(Optional.of(order));
        when(userRepository.findById(5L)).thenReturn(Optional.of(support));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderDto result = orderService.confirmMedicationDelivery(5L, 9L, "Entregado en portería");

        assertThat(result.status()).isEqualTo(OrderStatus.COMPLETED);
        assertThat(result.deliveredAt()).isNotNull();
        assertThat(result.deliveryNotes()).isEqualTo("Entregado en portería");
    }

    @Test
    void createOrderForAppointment_withStructuredItems_persistsItemsAndLink() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).firstName("Jorge").lastName("Ramirez").build();
        Appointment appt = Appointment.builder().id(77L).patient(patient).doctor(doctor).build();

        when(appointmentRepository.findWithDetailsById(77L)).thenReturn(Optional.of(appt));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        CreateOrderRequest req = new CreateOrderRequest(
            OrderType.MEDICATION,
            "",
            true,
            java.util.List.of(new OrderItemRequest(
                "Losartán 50 mg", null, "50 mg", "Oral", "Cada 24 horas", "30 días", 30, "Tomar en la mañana"
            ))
        );

        OrderDto result = orderService.createOrderForAppointment(2L, 77L, req);
        assertThat(result.sourceAppointmentId()).isEqualTo(77L);
        assertThat(result.status()).isEqualTo(OrderStatus.PENDING);
        assertThat(result.description()).contains("Losartán 50 mg");
        assertThat(result.items()).hasSize(1);
        assertThat(result.items().get(0).dosage()).isEqualTo("50 mg");
    }
}
