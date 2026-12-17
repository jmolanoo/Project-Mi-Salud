package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ClinicLocation;
import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.entity.SpecialtyConfig;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.NotificationType;
import co.usco.misalud.domain.enums.OrderStatus;
import co.usco.misalud.domain.enums.OrderType;
import co.usco.misalud.dto.request.ScheduleAppointmentRequest;
import co.usco.misalud.dto.response.AppointmentDto;
import co.usco.misalud.dto.response.AvailableAppointmentsResponse;
import co.usco.misalud.dto.response.DayAppointmentsResponse;
import co.usco.misalud.dto.response.DoctorCalendarResponse;
import co.usco.misalud.dto.response.OrderDto;
import co.usco.misalud.dto.response.PatientAppointmentsResponse;
import co.usco.misalud.dto.response.ReceptionDayResponse;
import co.usco.misalud.dto.response.ScheduleBlockDto;
import co.usco.misalud.dto.response.UserSummaryDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ConflictException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.AppointmentMapper;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ClinicLocationRepository;
import co.usco.misalud.repository.OrderRepository;
import co.usco.misalud.repository.SpecialtyConfigRepository;
import co.usco.misalud.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AppointmentService {

    private static final Sort SORT_DATE_TIME_ASC = Sort.by(Sort.Direction.ASC, "date").and(Sort.by(Sort.Direction.ASC, "time"));
    private static final int MIN_BOOKING_LEAD_MINUTES = 15;

    public static final List<AppointmentStatus> ACTIVE_BOOKING_STATUSES = List.of(
        AppointmentStatus.SCHEDULED,
        AppointmentStatus.CHECKED_IN,
        AppointmentStatus.IN_PROGRESS
    );

    private static final List<AppointmentStatus> CLINICAL_DAY_STATUSES = List.of(
        AppointmentStatus.SCHEDULED,
        AppointmentStatus.CHECKED_IN,
        AppointmentStatus.IN_PROGRESS,
        AppointmentStatus.FINISHED,
        AppointmentStatus.NO_SHOW
    );

    private static final List<AppointmentStatus> CALENDAR_STATUSES = List.of(
        AppointmentStatus.SCHEDULED,
        AppointmentStatus.CHECKED_IN,
        AppointmentStatus.IN_PROGRESS,
        AppointmentStatus.FINISHED,
        AppointmentStatus.NO_SHOW,
        AppointmentStatus.BLOCKED
    );

    private static final List<AppointmentStatus> PATIENT_HISTORY_STATUSES = List.of(
        AppointmentStatus.FINISHED,
        AppointmentStatus.NO_SHOW
    );

    private final AppointmentRepository appointmentRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ClinicLocationRepository clinicLocationRepository;
    private final SpecialtyConfigRepository specialtyConfigRepository;
    private final OrderService orderService;
    private final ClinicalEncounterService clinicalEncounterService;
    private final WaitlistService waitlistService;
    private final ScheduleBlockService scheduleBlockService;
    private final NotificationService notificationService;
    private final AppointmentMapper appointmentMapper;
    private final UserMapper userMapper;

    @Transactional(readOnly = true)
    public PatientAppointmentsResponse getPatientAppointments(Long patientId) {
        List<AppointmentDto> scheduled = appointmentRepository
            .findByStatusInAndPatientId(ACTIVE_BOOKING_STATUSES, patientId, SORT_DATE_TIME_ASC)
            .stream()
            .map(appointmentMapper::toDto)
            .toList();
        List<AppointmentDto> finished = appointmentRepository
            .findByStatusInAndPatientId(PATIENT_HISTORY_STATUSES, patientId, SORT_DATE_TIME_ASC)
            .stream()
            .map(appointmentMapper::toDto)
            .toList();
        return new PatientAppointmentsResponse(scheduled, finished);
    }

    @Transactional(readOnly = true)
    public List<AppointmentDto> findByStatusAndPatient(AppointmentStatus status, Long patientId) {
        return appointmentRepository.findByStatusAndPatientId(status, patientId, SORT_DATE_TIME_ASC)
            .stream()
            .map(appointmentMapper::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public AvailableAppointmentsResponse getAvailableAppointmentsForPatient(Long patientId, MedicalSpecialty specialty) {
        return getAvailableAppointmentsForPatient(patientId, specialty, null);
    }

    @Transactional(readOnly = true)
    public AvailableAppointmentsResponse getAvailableAppointmentsForPatient(
        Long patientId,
        MedicalSpecialty specialty,
        Long clinicLocationId
    ) {
        boolean requiresOrder = requiresAuthorizedOrder(specialty);
        List<OrderDto> authorizedOrders = List.of();

        if (requiresOrder) {
            OrderType orderType = expectedOrderType(specialty);
            authorizedOrders = orderService.getAuthorizedOrdersByType(patientId, orderType);
            if (authorizedOrders.isEmpty()) {
                throw new BusinessRuleException("dontHaveOrderAuthorization", "No authorized order for this appointment type");
            }
        } else if (appointmentRepository.existsByPatientIdAndDoctorMedicalSpecialtyAndStatusIn(
            patientId, specialty, ACTIVE_BOOKING_STATUSES
        )) {
            throw new BusinessRuleException("alreadyAppointmentScheduled", "Patient already has an appointment of this type scheduled");
        }

        List<AppointmentDto> available = findFutureAvailableSlots(specialty, clinicLocationId);
        return new AvailableAppointmentsResponse(requiresOrder, authorizedOrders, available);
    }

    @Transactional
    public AppointmentDto scheduleAppointment(Long patientId, ScheduleAppointmentRequest request) {
        User patient = userRepository.findById(patientId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Patient not found"));
        Appointment appointment = appointmentRepository.findWithDetailsById(request.getAppointmentId())
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));

        if (appointment.getStatus() != AppointmentStatus.AVAILABLE) {
            throw new ConflictException("appointment.notAvailable", "Only available appointments can be scheduled");
        }
        assertSlotIsNotInPast(appointment);

        MedicalSpecialty specialty = appointment.getDoctor().getMedicalSpecialty();
        AppointmentModality modality = request.getModality() != null ? request.getModality() : AppointmentModality.IN_PERSON;
        validateModalityAllowed(specialty, modality);

        if (requiresAuthorizedOrder(specialty)) {
            if (request.getOrderId() == null) {
                throw new BusinessRuleException("dontHaveOrderAuthorization", "An authorized order is required");
            }
            Order order = orderRepository.findWithDetailsById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("order.notFound", "Order not found"));

            OrderType expected = expectedOrderType(specialty);
            if (order.getOrderType() != expected) {
                throw new BusinessRuleException("order.typeMismatch", "Order type does not match appointment specialty");
            }
            if (!order.getPatient().getId().equals(patientId) || order.getStatus() != OrderStatus.AUTHORIZED) {
                throw new BusinessRuleException("dontHaveOrderAuthorization", "Order is not authorized for this patient");
            }
            if (order.getExpiresAt() != null && !order.getExpiresAt().isAfter(LocalDateTime.now())) {
                throw new BusinessRuleException("order.expired", "Order authorization has expired");
            }

            order.setStatus(OrderStatus.COMPLETED);
            orderRepository.save(order);
            appointment.setOrder(order);
        } else if (appointmentRepository.existsByPatientIdAndDoctorMedicalSpecialtyAndStatusIn(
            patientId, specialty, ACTIVE_BOOKING_STATUSES
        )) {
            throw new BusinessRuleException("alreadyAppointmentScheduled", "Patient already has an appointment of this type scheduled");
        }

        if (modality == AppointmentModality.IN_PERSON && request.getClinicLocationId() != null) {
            ClinicLocation location = clinicLocationRepository.findById(request.getClinicLocationId())
                .filter(ClinicLocation::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("catalog.locationNotFound", "Clinic location not found"));
            appointment.setClinicLocation(location);
            appointment.setPlace(location.getPlaceType());
        }

        appointment.setPatient(patient);
        appointment.setModality(modality);
        appointment.setStatus(AppointmentStatus.SCHEDULED);
        AppointmentDto saved = appointmentMapper.toDto(appointmentRepository.save(appointment));
        waitlistService.fulfillIfPresent(patientId, specialty);
        notificationService.notify(
            patient,
            NotificationType.APPOINTMENT_BOOKED,
            "Cita médica agendada",
            "Tu cita fue agendada para el " + appointment.getDate() + " a las " + appointment.getTime() + ".",
            "/patient/appointments"
        );
        return saved;
    }

    @Transactional(readOnly = true)
    public List<AppointmentDto> getRescheduleOptions(Long patientId, Long appointmentId) {
        Appointment current = getScheduledAppointmentOwnedByPatient(patientId, appointmentId);
        return findFutureAvailableSlots(current.getDoctor().getMedicalSpecialty(), null);
    }

    @Transactional
    public AppointmentDto rescheduleAppointment(Long patientId, Long currentAppointmentId, Long newAppointmentId) {
        if (currentAppointmentId.equals(newAppointmentId)) {
            throw new BusinessRuleException("appointment.sameSlot", "New appointment must be different");
        }
        Appointment current = getScheduledAppointmentOwnedByPatient(patientId, currentAppointmentId);
        if (LocalDateTime.of(current.getDate(), current.getTime()).isBefore(LocalDateTime.now())) {
            throw new BusinessRuleException("appointment.cannotCancelPast", "Past appointments cannot be rescheduled");
        }

        Appointment target = appointmentRepository.findWithDetailsById(newAppointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));

        if (target.getStatus() != AppointmentStatus.AVAILABLE) {
            throw new ConflictException("appointment.notAvailable", "Target appointment is no longer available");
        }
        assertSlotIsNotInPast(target);

        if (target.getDoctor().getMedicalSpecialty() != current.getDoctor().getMedicalSpecialty()) {
            throw new BusinessRuleException("appointment.specialtyMismatch", "Rescheduled appointment must have the same specialty");
        }

        Order linkedOrder = current.getOrder();
        User patient = current.getPatient();
        AppointmentModality modality = current.getModality() != null ? current.getModality() : AppointmentModality.IN_PERSON;
        ClinicLocation clinicLocation = current.getClinicLocation();

        current.setPatient(null);
        current.setOrder(null);
        current.setCheckedInAt(null);
        current.setStartedAt(null);
        current.setModality(AppointmentModality.IN_PERSON);
        current.setStatus(AppointmentStatus.AVAILABLE);
        appointmentRepository.save(current);

        target.setPatient(patient);
        target.setOrder(linkedOrder);
        target.setModality(modality);
        if (clinicLocation != null) {
            target.setClinicLocation(clinicLocation);
            target.setPlace(clinicLocation.getPlaceType());
        }
        target.setStatus(AppointmentStatus.SCHEDULED);
        AppointmentDto saved = appointmentMapper.toDto(appointmentRepository.save(target));
        notificationService.notify(
            patient,
            NotificationType.APPOINTMENT_RESCHEDULED,
            "Cita médica reprogramada",
            "Tu cita fue reprogramada para el " + target.getDate() + " a las " + target.getTime() + ".",
            "/patient/appointments"
        );
        return saved;
    }

    @Transactional
    public void cancelAppointment(Long patientId, Long appointmentId) {
        Appointment appointment = getScheduledAppointmentOwnedByPatient(patientId, appointmentId);
        if (LocalDateTime.of(appointment.getDate(), appointment.getTime()).isBefore(LocalDateTime.now())) {
            throw new BusinessRuleException("appointment.cannotCancelPast", "Past appointments cannot be canceled");
        }

        if (appointment.getOrder() != null) {
            Order order = appointment.getOrder();
            order.setStatus(OrderStatus.AUTHORIZED);
            orderRepository.save(order);
        }

        MedicalSpecialty specialty = appointment.getDoctor().getMedicalSpecialty();
        User previousPatient = appointment.getPatient();
        appointment.setPatient(null);
        appointment.setOrder(null);
        appointment.setCheckedInAt(null);
        appointment.setStartedAt(null);
        appointment.setModality(AppointmentModality.IN_PERSON);
        appointment.setStatus(AppointmentStatus.AVAILABLE);
        appointmentRepository.save(appointment);

        notificationService.notify(
            previousPatient,
            NotificationType.APPOINTMENT_CANCELED,
            "Cita médica cancelada",
            "Se canceló tu cita del " + appointment.getDate() + " a las " + appointment.getTime() + ".",
            "/patient/appointments"
        );

        if (!LocalDateTime.of(appointment.getDate(), appointment.getTime()).isBefore(LocalDateTime.now())) {
            waitlistService.notifyNextWaitingPatient(specialty, appointment.getId());
        }
    }

    @Transactional(readOnly = true)
    public DayAppointmentsResponse getDoctorTodayAppointments(Long doctorId) {
        LocalDate today = LocalDate.now();
        List<AppointmentDto> appointments = appointmentRepository
            .findByDoctorIdAndDateAndStatusIn(doctorId, today, CLINICAL_DAY_STATUSES, SORT_DATE_TIME_ASC)
            .stream()
            .map(appointmentMapper::toDto)
            .toList();
        long scheduledCount = appointments.stream().filter(a -> a.status() == AppointmentStatus.SCHEDULED).count();
        long checkedInCount = appointments.stream().filter(a -> a.status() == AppointmentStatus.CHECKED_IN).count();
        long inProgressCount = appointments.stream().filter(a -> a.status() == AppointmentStatus.IN_PROGRESS).count();
        long completedCount = appointments.stream().filter(a -> a.status() == AppointmentStatus.FINISHED).count();
        long noShowCount = appointments.stream().filter(a -> a.status() == AppointmentStatus.NO_SHOW).count();
        return new DayAppointmentsResponse(
            appointments,
            scheduledCount,
            completedCount,
            checkedInCount,
            inProgressCount,
            noShowCount
        );
    }

    @Transactional(readOnly = true)
    public List<AppointmentDto> getDoctorUpcomingAppointments(Long doctorId) {
        LocalDate today = LocalDate.now();
        return appointmentRepository
            .findByDoctorIdAndDateAfterAndStatusIn(doctorId, today, ACTIVE_BOOKING_STATUSES, SORT_DATE_TIME_ASC)
            .stream()
            .map(appointmentMapper::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public DoctorCalendarResponse getDoctorCalendar(Long doctorId, LocalDate startDate, LocalDate endDate) {
        LocalDate start = startDate != null ? startDate : LocalDate.now();
        LocalDate end = endDate != null && !endDate.isBefore(start) ? endDate : start.plusDays(6);
        List<AppointmentDto> appointments = appointmentRepository
            .findByDoctorIdAndDateBetweenAndStatusIn(doctorId, start, end, CALENDAR_STATUSES, SORT_DATE_TIME_ASC)
            .stream()
            .map(appointmentMapper::toDto)
            .toList();
        List<ScheduleBlockDto> blocks = scheduleBlockService.getDoctorBlocksInRange(doctorId, start, end);
        return new DoctorCalendarResponse(start, end, appointments, blocks);
    }

    @Transactional(readOnly = true)
    public AppointmentDto getDoctorAppointmentById(Long doctorId, Long appointmentId) {
        Appointment appointment = getAppointmentAssignedToDoctor(doctorId, appointmentId);
        return appointmentMapper.toDto(appointment);
    }

    @Transactional
    public AppointmentDto startAppointment(Long doctorId, Long appointmentId) {
        Appointment appointment = getAppointmentAssignedToDoctor(doctorId, appointmentId);
        if (appointment.getStatus() == AppointmentStatus.IN_PROGRESS) {
            return appointmentMapper.toDto(appointment);
        }
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED
            && appointment.getStatus() != AppointmentStatus.CHECKED_IN) {
            throw new BusinessRuleException("appointment.invalidStatusTransition", "Appointment cannot be started from current status");
        }
        appointment.setStatus(AppointmentStatus.IN_PROGRESS);
        if (appointment.getStartedAt() == null) {
            appointment.setStartedAt(LocalDateTime.now());
        }
        return appointmentMapper.toDto(appointmentRepository.save(appointment));
    }

    @Transactional
    public AppointmentDto markNoShowByDoctor(Long doctorId, Long appointmentId) {
        Appointment appointment = getAppointmentAssignedToDoctor(doctorId, appointmentId);
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED
            && appointment.getStatus() != AppointmentStatus.CHECKED_IN) {
            throw new BusinessRuleException("appointment.invalidStatusTransition", "Appointment cannot be marked as no-show from current status");
        }
        appointment.setStatus(AppointmentStatus.NO_SHOW);
        return appointmentMapper.toDto(appointmentRepository.save(appointment));
    }

    @Transactional
    public void finishAppointment(Long doctorId, Long appointmentId) {
        Appointment appointment = getAppointmentAssignedToDoctor(doctorId, appointmentId);
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED
            && appointment.getStatus() != AppointmentStatus.CHECKED_IN
            && appointment.getStatus() != AppointmentStatus.IN_PROGRESS
            && appointment.getStatus() != AppointmentStatus.FINISHED) {
            throw new BusinessRuleException("appointment.invalidStatusTransition", "Appointment cannot be finished from current status");
        }
        appointment.setStatus(AppointmentStatus.FINISHED);
        appointmentRepository.save(appointment);
        clinicalEncounterService.finalizeEncounterForAppointment(doctorId, appointmentId);
    }

    @Transactional(readOnly = true)
    public ReceptionDayResponse getReceptionTodayAppointments() {
        LocalDate today = LocalDate.now();
        List<AppointmentDto> appointments = appointmentRepository
            .findByDateAndStatusIn(today, CLINICAL_DAY_STATUSES, SORT_DATE_TIME_ASC)
            .stream()
            .map(appointmentMapper::toDto)
            .toList();
        long scheduledCount = appointments.stream().filter(a -> a.status() == AppointmentStatus.SCHEDULED).count();
        long checkedInCount = appointments.stream().filter(a -> a.status() == AppointmentStatus.CHECKED_IN).count();
        long inProgressCount = appointments.stream().filter(a -> a.status() == AppointmentStatus.IN_PROGRESS).count();
        long completedCount = appointments.stream().filter(a -> a.status() == AppointmentStatus.FINISHED).count();
        long noShowCount = appointments.stream().filter(a -> a.status() == AppointmentStatus.NO_SHOW).count();
        return new ReceptionDayResponse(
            today,
            appointments,
            scheduledCount,
            checkedInCount,
            inProgressCount,
            completedCount,
            noShowCount
        );
    }

    @Transactional
    public AppointmentDto checkInAppointment(Long appointmentId) {
        Appointment appointment = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));
        if (appointment.getStatus() == AppointmentStatus.CHECKED_IN) {
            return appointmentMapper.toDto(appointment);
        }
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED) {
            throw new BusinessRuleException("appointment.invalidStatusTransition", "Only scheduled appointments can be checked in");
        }
        appointment.setStatus(AppointmentStatus.CHECKED_IN);
        appointment.setCheckedInAt(LocalDateTime.now());
        return appointmentMapper.toDto(appointmentRepository.save(appointment));
    }

    @Transactional
    public AppointmentDto markNoShowBySupport(Long appointmentId) {
        Appointment appointment = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED
            && appointment.getStatus() != AppointmentStatus.CHECKED_IN) {
            throw new BusinessRuleException("appointment.invalidStatusTransition", "Appointment cannot be marked as no-show from current status");
        }
        appointment.setStatus(AppointmentStatus.NO_SHOW);
        return appointmentMapper.toDto(appointmentRepository.save(appointment));
    }

    @Transactional(readOnly = true)
    public List<UserSummaryDto> getDoctorPatients(Long doctorId, String documentNumber) {
        List<User> patients = (documentNumber == null || documentNumber.isBlank())
            ? appointmentRepository.findDistinctPatientsByDoctorId(doctorId)
            : appointmentRepository.findDistinctPatientsByDoctorIdAndDocumentNumber(doctorId, documentNumber.trim());
        return patients.stream().map(userMapper::toSummary).toList();
    }

    private List<AppointmentDto> findFutureAvailableSlots(MedicalSpecialty specialty, Long clinicLocationId) {
        LocalDate today = LocalDate.now();
        LocalTime minTimeToday = LocalTime.now().plusMinutes(MIN_BOOKING_LEAD_MINUTES);
        return appointmentRepository.findFutureAvailableBySpecialty(specialty, today, minTimeToday)
            .stream()
            .filter(a -> clinicLocationId == null
                || a.getClinicLocation() == null
                || a.getClinicLocation().getId().equals(clinicLocationId)
                || clinicLocationMatchesPlace(clinicLocationId, a.getPlace()))
            .map(appointmentMapper::toDto)
            .toList();
    }

    private boolean clinicLocationMatchesPlace(Long clinicLocationId, co.usco.misalud.domain.enums.AppointmentPlace place) {
        return clinicLocationRepository.findById(clinicLocationId)
            .map(loc -> loc.getPlaceType() == place)
            .orElse(true);
    }

    private Appointment getAppointmentAssignedToDoctor(Long doctorId, Long appointmentId) {
        Appointment appointment = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));
        if (!appointment.getDoctor().getId().equals(doctorId)) {
            throw new BusinessRuleException("appointment.notAssignedToDoctor", "Appointment is not assigned to current doctor");
        }
        return appointment;
    }

    private Appointment getScheduledAppointmentOwnedByPatient(Long patientId, Long appointmentId) {
        Appointment appointment = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));

        if (appointment.getPatient() == null || !appointment.getPatient().getId().equals(patientId)) {
            throw new BusinessRuleException("appointment.notOwnedByPatient", "Appointment does not belong to current patient");
        }
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED) {
            throw new BusinessRuleException("appointment.cannotCancel", "Only scheduled appointments can be modified");
        }
        return appointment;
    }

    private void validateModalityAllowed(MedicalSpecialty specialty, AppointmentModality modality) {
        if (modality != AppointmentModality.TELEMEDICINE) {
            return;
        }
        boolean allowed = specialtyConfigRepository.findByCode(specialty)
            .map(SpecialtyConfig::isTelemedicineAllowed)
            .orElse(specialty == MedicalSpecialty.GENERAL || specialty == MedicalSpecialty.SPECIALIST);
        if (!allowed) {
            throw new BusinessRuleException("appointment.telemedicineNotAllowed", "Telemedicine is not allowed for this specialty");
        }
    }

    private void assertSlotIsNotInPast(Appointment appointment) {
        LocalDateTime slotDateTime = LocalDateTime.of(appointment.getDate(), appointment.getTime());
        if (slotDateTime.isBefore(LocalDateTime.now())) {
            throw new BusinessRuleException("appointment.inPast", "Cannot schedule an appointment in the past");
        }
    }

    private boolean requiresAuthorizedOrder(MedicalSpecialty specialty) {
        return specialtyConfigRepository.findByCode(specialty)
            .map(SpecialtyConfig::isRequiresOrder)
            .orElse(specialty == MedicalSpecialty.LABORATORY || specialty == MedicalSpecialty.SPECIALIST);
    }

    private OrderType expectedOrderType(MedicalSpecialty specialty) {
        return specialty == MedicalSpecialty.LABORATORY
            ? OrderType.LAB_APPOINTMENT
            : OrderType.SPECIALIST_APPOINTMENT;
    }
}
