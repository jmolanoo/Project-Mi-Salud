package co.usco.misalud;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.entity.SpecialtyConfig;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.AppointmentPlace;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.OrderStatus;
import co.usco.misalud.domain.enums.OrderType;
import co.usco.misalud.dto.request.ScheduleAppointmentRequest;
import co.usco.misalud.dto.response.AppointmentDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.mapper.AppointmentMapper;
import co.usco.misalud.mapper.CatalogMapper;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ClinicLocationRepository;
import co.usco.misalud.repository.OrderRepository;
import co.usco.misalud.repository.SpecialtyConfigRepository;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.service.AppointmentService;
import co.usco.misalud.service.ClinicalEncounterService;
import co.usco.misalud.service.NotificationService;
import co.usco.misalud.service.OrderService;
import co.usco.misalud.service.ScheduleBlockService;
import co.usco.misalud.service.WaitlistService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

    @Mock
    private AppointmentRepository appointmentRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ClinicLocationRepository clinicLocationRepository;
    @Mock
    private SpecialtyConfigRepository specialtyConfigRepository;
    @Mock
    private OrderService orderService;
    @Mock
    private ClinicalEncounterService clinicalEncounterService;
    @Mock
    private WaitlistService waitlistService;
    @Mock
    private ScheduleBlockService scheduleBlockService;
    @Mock
    private NotificationService notificationService;

    private final UserMapper userMapper = new UserMapper();
    private final CatalogMapper catalogMapper = new CatalogMapper(userMapper);
    @Spy
    private AppointmentMapper appointmentMapper = new AppointmentMapper(userMapper, catalogMapper);

    @InjectMocks
    private AppointmentService appointmentService;

    @Test
    void getAvailableAppointments_generalAlreadyScheduled_throwsBusinessRuleException() {
        when(appointmentRepository.existsByPatientIdAndDoctorMedicalSpecialtyAndStatusIn(
            1L, MedicalSpecialty.GENERAL, AppointmentService.ACTIVE_BOOKING_STATUSES
        )).thenReturn(true);

        assertThatThrownBy(() -> appointmentService.getAvailableAppointmentsForPatient(1L, MedicalSpecialty.GENERAL))
            .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void getAvailableAppointments_laboratoryWithoutOrder_throwsBusinessRuleException() {
        when(orderService.getAuthorizedOrdersByType(1L, OrderType.LAB_APPOINTMENT)).thenReturn(List.of());

        assertThatThrownBy(() -> appointmentService.getAvailableAppointmentsForPatient(1L, MedicalSpecialty.LABORATORY))
            .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void scheduleAppointment_pastSlot_throwsBusinessRuleException() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).medicalSpecialty(MedicalSpecialty.GENERAL).build();
        Appointment pastAppointment = Appointment.builder()
            .id(99L).date(LocalDate.now().minusDays(1)).time(LocalTime.of(10, 0))
            .place(AppointmentPlace.CLINIC_CENTER).status(AppointmentStatus.AVAILABLE)
            .doctor(doctor).build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(appointmentRepository.findWithDetailsById(99L)).thenReturn(Optional.of(pastAppointment));

        assertThatThrownBy(() -> appointmentService.scheduleAppointment(1L, new ScheduleAppointmentRequest(99L, null)))
            .isInstanceOf(BusinessRuleException.class)
            .extracting("code")
            .isEqualTo("appointment.inPast");
    }

    @Test
    void scheduleAppointment_orderTypeMismatch_throwsBusinessRuleException() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).medicalSpecialty(MedicalSpecialty.SPECIALIST).build();
        Order medicationOrder = Order.builder().id(10L).patient(patient).doctor(doctor)
            .orderType(OrderType.MEDICATION).status(OrderStatus.AUTHORIZED).build();
        Appointment appointment = Appointment.builder()
            .id(100L).date(LocalDate.now().plusDays(1)).time(LocalTime.of(10, 0))
            .place(AppointmentPlace.CLINIC_CENTER).status(AppointmentStatus.AVAILABLE)
            .doctor(doctor).build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(appointmentRepository.findWithDetailsById(100L)).thenReturn(Optional.of(appointment));
        when(orderRepository.findWithDetailsById(10L)).thenReturn(Optional.of(medicationOrder));

        assertThatThrownBy(() -> appointmentService.scheduleAppointment(1L, new ScheduleAppointmentRequest(100L, 10L)))
            .isInstanceOf(BusinessRuleException.class)
            .extracting("code")
            .isEqualTo("order.typeMismatch");
    }

    @Test
    void scheduleRescheduleAndCancelAppointment_withOrder_updatesStatusCorrectly() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).firstName("Pedro").lastName("Gonzalez")
            .medicalSpecialty(MedicalSpecialty.LABORATORY).build();
        Order order = Order.builder().id(10L).patient(patient).doctor(doctor)
            .orderType(OrderType.LAB_APPOINTMENT).status(OrderStatus.AUTHORIZED)
            .expiresAt(LocalDateTime.now().plusDays(30)).build();
        Appointment slot1 = Appointment.builder()
            .id(100L).date(LocalDate.now().plusDays(1)).time(LocalTime.of(10, 0))
            .place(AppointmentPlace.DIAGNOSTIC_CENTER).status(AppointmentStatus.AVAILABLE)
            .doctor(doctor).build();
        Appointment slot2 = Appointment.builder()
            .id(101L).date(LocalDate.now().plusDays(2)).time(LocalTime.of(11, 0))
            .place(AppointmentPlace.DIAGNOSTIC_CENTER).status(AppointmentStatus.AVAILABLE)
            .doctor(doctor).build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(appointmentRepository.findWithDetailsById(100L)).thenReturn(Optional.of(slot1));
        when(appointmentRepository.findWithDetailsById(101L)).thenReturn(Optional.of(slot2));
        when(orderRepository.findWithDetailsById(10L)).thenReturn(Optional.of(order));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        AppointmentDto scheduled = appointmentService.scheduleAppointment(1L, new ScheduleAppointmentRequest(100L, 10L));
        assertThat(scheduled.status()).isEqualTo(AppointmentStatus.SCHEDULED);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.COMPLETED);

        AppointmentDto rescheduled = appointmentService.rescheduleAppointment(1L, 100L, 101L);
        assertThat(rescheduled.id()).isEqualTo(101L);
        assertThat(rescheduled.status()).isEqualTo(AppointmentStatus.SCHEDULED);
        assertThat(slot1.getStatus()).isEqualTo(AppointmentStatus.AVAILABLE);
        assertThat(slot2.getOrder()).isEqualTo(order);

        appointmentService.cancelAppointment(1L, 101L);
        assertThat(slot2.getStatus()).isEqualTo(AppointmentStatus.AVAILABLE);
        assertThat(slot2.getPatient()).isNull();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.AUTHORIZED);
        verify(orderRepository, times(2)).save(order);
        verify(waitlistService).notifyNextWaitingPatient(MedicalSpecialty.LABORATORY, 101L);
    }

    @Test
    void scheduleAppointment_telemedicineDisallowedForDentistry_throwsBusinessRuleException() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User dentist = User.builder().id(3L).medicalSpecialty(MedicalSpecialty.DENTISTRY).build();
        Appointment slot = Appointment.builder()
            .id(120L).date(LocalDate.now().plusDays(1)).time(LocalTime.of(9, 0))
            .place(AppointmentPlace.DENTAL_CENTER).status(AppointmentStatus.AVAILABLE)
            .doctor(dentist).build();
        SpecialtyConfig config = SpecialtyConfig.builder()
            .code(MedicalSpecialty.DENTISTRY).requiresOrder(false).telemedicineAllowed(false)
            .defaultPlace(AppointmentPlace.DENTAL_CENTER).build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(appointmentRepository.findWithDetailsById(120L)).thenReturn(Optional.of(slot));
        when(specialtyConfigRepository.findByCode(MedicalSpecialty.DENTISTRY)).thenReturn(Optional.of(config));

        ScheduleAppointmentRequest req = new ScheduleAppointmentRequest(120L, null, AppointmentModality.TELEMEDICINE, null);
        assertThatThrownBy(() -> appointmentService.scheduleAppointment(1L, req))
            .isInstanceOf(BusinessRuleException.class)
            .extracting("code")
            .isEqualTo("appointment.telemedicineNotAllowed");
    }

    @Test
    void checkInAndStartAppointment_transitionsLifecycleStatusesCorrectly() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).firstName("Jorge").lastName("Ramirez")
            .medicalSpecialty(MedicalSpecialty.GENERAL).build();
        Appointment appt = Appointment.builder()
            .id(200L).date(LocalDate.now()).time(LocalTime.of(10, 0))
            .place(AppointmentPlace.CLINIC_CENTER).status(AppointmentStatus.SCHEDULED)
            .patient(patient).doctor(doctor).build();

        when(appointmentRepository.findWithDetailsById(200L)).thenReturn(Optional.of(appt));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        AppointmentDto checkedIn = appointmentService.checkInAppointment(200L);
        assertThat(checkedIn.status()).isEqualTo(AppointmentStatus.CHECKED_IN);
        assertThat(checkedIn.checkedInAt()).isNotNull();

        AppointmentDto inProgress = appointmentService.startAppointment(2L, 200L);
        assertThat(inProgress.status()).isEqualTo(AppointmentStatus.IN_PROGRESS);
        assertThat(inProgress.startedAt()).isNotNull();
    }
}
