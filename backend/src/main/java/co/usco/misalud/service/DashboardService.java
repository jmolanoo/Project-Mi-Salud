package co.usco.misalud.service;

import co.usco.misalud.domain.entity.ClinicalEncounter;
import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.OrderStatus;
import co.usco.misalud.domain.enums.OrderType;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.domain.enums.ScheduleBlockStatus;
import co.usco.misalud.domain.enums.WaitlistStatus;
import co.usco.misalud.dto.response.AdminAnalyticsDto;
import co.usco.misalud.dto.response.AppointmentDto;
import co.usco.misalud.dto.response.ChartMetricDto;
import co.usco.misalud.dto.response.DayAppointmentsResponse;
import co.usco.misalud.dto.response.DoctorOccupancyDto;
import co.usco.misalud.dto.response.MedicalDashboardDto;
import co.usco.misalud.dto.response.PatientDashboardDto;
import co.usco.misalud.dto.response.PendingOrderSlaDto;
import co.usco.misalud.dto.response.ReceptionDayResponse;
import co.usco.misalud.dto.response.SupportDashboardDto;
import co.usco.misalud.dto.response.VitalsPointDto;
import co.usco.misalud.mapper.AppointmentMapper;
import co.usco.misalud.mapper.ClinicalEncounterMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ClinicalEncounterRepository;
import co.usco.misalud.repository.ClinicLocationRepository;
import co.usco.misalud.repository.DocumentRepository;
import co.usco.misalud.repository.OrderRepository;
import co.usco.misalud.repository.ScheduleBlockRepository;
import co.usco.misalud.repository.SpecialtyConfigRepository;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.repository.WaitlistEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private static final Sort SORT_DATE_TIME_ASC = Sort.by(Sort.Direction.ASC, "date").and(Sort.by(Sort.Direction.ASC, "time"));
    private static final Sort SORT_CREATED_ASC = Sort.by(Sort.Direction.ASC, "createdAt");

    private final AppointmentService appointmentService;
    private final AppointmentRepository appointmentRepository;
    private final OrderRepository orderRepository;
    private final DocumentRepository documentRepository;
    private final ClinicalEncounterRepository encounterRepository;
    private final WaitlistEntryRepository waitlistEntryRepository;
    private final ScheduleBlockRepository scheduleBlockRepository;
    private final UserRepository userRepository;
    private final ClinicLocationRepository clinicLocationRepository;
    private final SpecialtyConfigRepository specialtyConfigRepository;
    private final AppointmentMapper appointmentMapper;

    @Transactional(readOnly = true)
    public PatientDashboardDto getPatientDashboard(Long patientId) {
        AppointmentDto nextAppt = appointmentRepository
            .findByStatusInAndPatientId(AppointmentService.ACTIVE_BOOKING_STATUSES, patientId, SORT_DATE_TIME_ASC)
            .stream()
            .findFirst()
            .map(appointmentMapper::toDto)
            .orElse(null);

        long pendingOrders = orderRepository.countByPatientIdAndStatus(patientId, OrderStatus.PENDING)
            + orderRepository.countByPatientIdAndStatus(patientId, OrderStatus.REQUESTING);
        long authorizedMeds = orderRepository.countByPatientIdAndOrderTypeAndStatus(patientId, OrderType.MEDICATION, OrderStatus.AUTHORIZED);
        long inDeliveryMeds = orderRepository.countByPatientIdAndOrderTypeAndStatus(patientId, OrderType.MEDICATION, OrderStatus.IN_DELIVERY);
        long totalDocs = documentRepository.countByPatientId(patientId);
        long activeWl = waitlistEntryRepository.countByPatientIdAndStatus(patientId, WaitlistStatus.ACTIVE);
        long notifiedWl = waitlistEntryRepository.countByPatientIdAndStatus(patientId, WaitlistStatus.NOTIFIED);

        List<ClinicalEncounter> encounters = encounterRepository.findByPatientIdAndFinalizedTrueOrderByFinalizedAtDesc(patientId);
        List<VitalsPointDto> vitalsHistory = encounters.stream()
            .filter(e -> e.getSystolicBp() != null || e.getWeightKg() != null || e.getHeightCm() != null)
            .limit(8)
            .sorted(Comparator.comparing(e -> e.getAppointment().getDate()))
            .map(e -> new VitalsPointDto(
                e.getAppointment().getDate(),
                e.getSystolicBp(),
                e.getDiastolicBp(),
                e.getWeightKg(),
                ClinicalEncounterMapper.computeBmi(e.getWeightKg(), e.getHeightCm())
            ))
            .toList();

        return new PatientDashboardDto(
            nextAppt,
            pendingOrders,
            authorizedMeds,
            inDeliveryMeds,
            totalDocs,
            activeWl,
            notifiedWl,
            vitalsHistory
        );
    }

    @Transactional(readOnly = true)
    public MedicalDashboardDto getMedicalDashboard(Long doctorId) {
        DayAppointmentsResponse day = appointmentService.getDoctorTodayAppointments(doctorId);
        AppointmentDto nextPatient = day.appointments().stream()
            .filter(a -> a.status() == AppointmentStatus.IN_PROGRESS)
            .findFirst()
            .or(() -> day.appointments().stream()
                .filter(a -> a.status() == AppointmentStatus.CHECKED_IN)
                .findFirst())
            .or(() -> day.appointments().stream()
                .filter(a -> a.status() == AppointmentStatus.SCHEDULED)
                .findFirst())
            .orElse(null);

        long pendingBlocks = scheduleBlockRepository.countByDoctorIdAndStatus(doctorId, ScheduleBlockStatus.PENDING);
        long distinctPatients = appointmentRepository.findDistinctPatientsByDoctorId(doctorId).size();

        return new MedicalDashboardDto(
            day.scheduledCount(),
            day.checkedInCount(),
            day.inProgressCount(),
            day.completedCount(),
            day.noShowCount(),
            nextPatient,
            pendingBlocks,
            distinctPatients
        );
    }

    @Transactional(readOnly = true)
    public SupportDashboardDto getSupportDashboard() {
        ReceptionDayResponse day = appointmentService.getReceptionTodayAppointments();
        List<Order> pendingOrders = orderRepository.findByStatus(OrderStatus.PENDING, SORT_CREATED_ASC);
        LocalDateTime now = LocalDateTime.now();

        long overdueCount = pendingOrders.stream()
            .filter(o -> o.getCreatedAt() != null && Duration.between(o.getCreatedAt(), now).toDays() >= 2)
            .count();

        List<PendingOrderSlaDto> oldest = pendingOrders.stream()
            .limit(6)
            .map(o -> new PendingOrderSlaDto(
                o.getId(),
                String.valueOf(o.getOrderType()),
                o.getPatient().getFirstName() + " " + o.getPatient().getLastName(),
                o.getDoctor().getFirstName() + " " + o.getDoctor().getLastName(),
                o.getCreatedAt(),
                o.getCreatedAt() != null ? Math.max(0, Duration.between(o.getCreatedAt(), now).toDays()) : 0
            ))
            .toList();

        long inDelivery = orderRepository.countByStatus(OrderStatus.IN_DELIVERY);

        return new SupportDashboardDto(
            day.scheduledCount(),
            day.checkedInCount(),
            day.inProgressCount(),
            day.completedCount(),
            pendingOrders.size(),
            overdueCount,
            inDelivery,
            oldest
        );
    }

    @Transactional(readOnly = true)
    public AdminAnalyticsDto getAdminDashboard() {
        long totalPatients = userRepository.countByRolesRoleName(RoleName.ROLE_PATIENT);
        long totalDoctors = userRepository.countByRolesRoleName(RoleName.ROLE_MEDICAL_STAFF);
        long totalSupport = userRepository.countByRolesRoleName(RoleName.ROLE_SUPPORT_STAFF);
        long activeLocations = clinicLocationRepository.findByActiveTrueOrderByNameAsc().size();
        long activeSpecialties = specialtyConfigRepository.findByActiveTrueOrderByIdAsc().size();
        long pendingBlocks = scheduleBlockRepository.countByStatus(ScheduleBlockStatus.PENDING);

        List<Object[]> statusRows = appointmentRepository.countGroupedByStatus();
        long finishedCount = 0;
        long noShowCount = 0;
        long bookedOrFinishedTotal = 0;
        List<ChartMetricDto> byStatus = new java.util.ArrayList<>();
        for (Object[] row : statusRows) {
            AppointmentStatus status = (AppointmentStatus) row[0];
            long count = ((Number) row[1]).longValue();
            if (status == AppointmentStatus.FINISHED) finishedCount = count;
            if (status == AppointmentStatus.NO_SHOW) noShowCount = count;
            if (status == AppointmentStatus.SCHEDULED
                || status == AppointmentStatus.CHECKED_IN
                || status == AppointmentStatus.IN_PROGRESS
                || status == AppointmentStatus.FINISHED
                || status == AppointmentStatus.NO_SHOW) {
                bookedOrFinishedTotal += count;
            }
            if (status != AppointmentStatus.AVAILABLE && status != AppointmentStatus.EXPIRED) {
                byStatus.add(new ChartMetricDto(status.name(), count));
            }
        }

        double completionRate = bookedOrFinishedTotal > 0 ? round1((finishedCount * 100.0) / bookedOrFinishedTotal) : 0.0;
        double noShowRate = bookedOrFinishedTotal > 0 ? round1((noShowCount * 100.0) / bookedOrFinishedTotal) : 0.0;

        List<ChartMetricDto> bySpecialty = appointmentRepository.countBookedGroupedBySpecialty()
            .stream()
            .filter(r -> r[0] != null)
            .map(r -> new ChartMetricDto(((MedicalSpecialty) r[0]).name(), ((Number) r[1]).longValue()))
            .toList();

        List<DoctorOccupancyDto> occupancy = appointmentRepository.computeDoctorOccupancyMetrics()
            .stream()
            .map(r -> {
                Long docId = ((Number) r[0]).longValue();
                String name = r[1] + " " + r[2];
                MedicalSpecialty spec = (MedicalSpecialty) r[3];
                long totalSlots = ((Number) r[4]).longValue();
                long usedSlots = ((Number) r[5]).longValue();
                double pct = totalSlots > 0 ? round1((usedSlots * 100.0) / totalSlots) : 0.0;
                return new DoctorOccupancyDto(docId, name, spec, totalSlots, usedSlots, pct);
            })
            .toList();

        long pendingOrders = orderRepository.countByStatus(OrderStatus.PENDING);
        long authorizedOrders = orderRepository.countByStatus(OrderStatus.AUTHORIZED) + orderRepository.countByStatus(OrderStatus.COMPLETED) + orderRepository.countByStatus(OrderStatus.IN_DELIVERY);
        long rejectedOrders = orderRepository.countByStatus(OrderStatus.REJECTED);

        List<Order> evaluated = orderRepository.findByStatus(OrderStatus.AUTHORIZED, SORT_CREATED_ASC);
        double avgAuthHours = evaluated.stream()
            .filter(o -> o.getCreatedAt() != null && o.getAuthorizedAt() != null)
            .mapToDouble(o -> Math.max(0.0, Duration.between(o.getCreatedAt(), o.getAuthorizedAt()).toMinutes() / 60.0))
            .average()
            .orElse(0.0);

        return new AdminAnalyticsDto(
            totalPatients,
            totalDoctors,
            totalSupport,
            activeLocations,
            activeSpecialties,
            pendingBlocks,
            bookedOrFinishedTotal,
            completionRate,
            noShowRate,
            pendingOrders,
            authorizedOrders,
            rejectedOrders,
            round1(avgAuthHours),
            bySpecialty,
            byStatus,
            occupancy
        );
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }
}
