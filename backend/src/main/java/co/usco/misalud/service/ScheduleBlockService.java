package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ScheduleBlock;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.NotificationType;
import co.usco.misalud.domain.enums.ScheduleBlockStatus;
import co.usco.misalud.dto.request.CreateScheduleBlockRequest;
import co.usco.misalud.dto.request.ReviewScheduleBlockRequest;
import co.usco.misalud.dto.response.ScheduleBlockDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.CatalogMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ScheduleBlockRepository;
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
public class ScheduleBlockService {

    private static final List<AppointmentStatus> AFFECTED_SCHEDULED_STATUSES = List.of(
        AppointmentStatus.SCHEDULED,
        AppointmentStatus.CHECKED_IN
    );
    private static final Sort SORT_DATE_TIME_ASC = Sort.by(Sort.Direction.ASC, "date").and(Sort.by(Sort.Direction.ASC, "time"));

    private final ScheduleBlockRepository scheduleBlockRepository;
    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final CatalogMapper catalogMapper;

    @Transactional(readOnly = true)
    public List<ScheduleBlockDto> getDoctorBlocks(Long doctorId) {
        return scheduleBlockRepository.findByDoctorIdOrderByCreatedAtDesc(doctorId)
            .stream()
            .map(this::toDtoWithAffectedCount)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ScheduleBlockDto> getDoctorBlocksInRange(Long doctorId, LocalDate startDate, LocalDate endDate) {
        return scheduleBlockRepository
            .findByDoctorIdAndStartDateLessThanEqualAndEndDateGreaterThanEqualOrderByStartDateAsc(doctorId, endDate, startDate)
            .stream()
            .map(this::toDtoWithAffectedCount)
            .toList();
    }

    @Transactional
    public ScheduleBlockDto requestBlock(Long doctorId, CreateScheduleBlockRequest request) {
        User doctor = userRepository.findById(doctorId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Doctor not found"));

        if (request.getEndDate().isBefore(request.getStartDate()) || request.getEndDate().isBefore(LocalDate.now())) {
            throw new BusinessRuleException("scheduleBlock.invalidRange", "Invalid schedule block date range");
        }
        if ((request.getStartTime() == null) != (request.getEndTime() == null)) {
            throw new BusinessRuleException("scheduleBlock.invalidRange", "Both startTime and endTime must be specified for partial-day blocks");
        }
        if (request.getStartTime() != null && !request.getEndTime().isAfter(request.getStartTime())) {
            throw new BusinessRuleException("scheduleBlock.invalidRange", "Block endTime must be after startTime");
        }

        ScheduleBlock block = ScheduleBlock.builder()
            .doctor(doctor)
            .startDate(request.getStartDate())
            .endDate(request.getEndDate())
            .startTime(request.getStartTime())
            .endTime(request.getEndTime())
            .blockType(request.getBlockType())
            .reason(request.getReason().trim())
            .status(ScheduleBlockStatus.PENDING)
            .createdAt(LocalDateTime.now())
            .build();

        return toDtoWithAffectedCount(scheduleBlockRepository.save(block));
    }

    @Transactional
    public void cancelDoctorBlock(Long doctorId, Long blockId) {
        ScheduleBlock block = scheduleBlockRepository.findById(blockId)
            .orElseThrow(() -> new ResourceNotFoundException("scheduleBlock.notFound", "Schedule block not found"));

        if (!block.getDoctor().getId().equals(doctorId)) {
            throw new BusinessRuleException("appointment.notAssignedToDoctor", "Schedule block does not belong to current doctor");
        }
        if (block.getStatus() != ScheduleBlockStatus.PENDING) {
            throw new BusinessRuleException("scheduleBlock.notPending", "Only pending schedule blocks can be canceled");
        }
        block.setStatus(ScheduleBlockStatus.CANCELED);
        scheduleBlockRepository.save(block);
    }

    @Transactional(readOnly = true)
    public List<ScheduleBlockDto> getAdminBlocks(ScheduleBlockStatus status) {
        List<ScheduleBlock> blocks = status == null
            ? scheduleBlockRepository.findAllByOrderByCreatedAtDesc()
            : scheduleBlockRepository.findByStatusOrderByCreatedAtDesc(status);
        return blocks.stream().map(this::toDtoWithAffectedCount).toList();
    }

    @Transactional
    public ScheduleBlockDto approveBlock(Long adminId, Long blockId, ReviewScheduleBlockRequest request) {
        ScheduleBlock block = scheduleBlockRepository.findById(blockId)
            .orElseThrow(() -> new ResourceNotFoundException("scheduleBlock.notFound", "Schedule block not found"));
        if (block.getStatus() != ScheduleBlockStatus.PENDING) {
            throw new BusinessRuleException("scheduleBlock.notPending", "Schedule block is no longer pending");
        }
        User admin = userRepository.findById(adminId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Admin not found"));

        block.setStatus(ScheduleBlockStatus.APPROVED);
        block.setReviewedBy(admin);
        block.setReviewedAt(LocalDateTime.now());
        block.setReviewNotes(request != null && request.getReviewNotes() != null ? request.getReviewNotes().trim() : null);
        ScheduleBlock saved = scheduleBlockRepository.save(block);

        List<Appointment> availableSlots = appointmentRepository.findByDoctorIdAndDateBetweenAndStatusIn(
            saved.getDoctor().getId(),
            saved.getStartDate(),
            saved.getEndDate(),
            List.of(AppointmentStatus.AVAILABLE),
            SORT_DATE_TIME_ASC
        );
        List<Appointment> toBlock = availableSlots.stream()
            .filter(slot -> matchesBlock(saved, slot.getDate(), slot.getTime()))
            .peek(slot -> slot.setStatus(AppointmentStatus.BLOCKED))
            .toList();
        if (!toBlock.isEmpty()) {
            appointmentRepository.saveAll(toBlock);
        }

        notificationService.notify(
            saved.getDoctor(),
            NotificationType.BLOCK_APPROVED,
            "Bloqueo de agenda aprobado",
            "Tu solicitud de bloqueo del " + saved.getStartDate() + " al " + saved.getEndDate() + " fue aprobada.",
            "/medical-staff/all-appointments"
        );

        return toDtoWithAffectedCount(saved);
    }

    @Transactional
    public ScheduleBlockDto rejectBlock(Long adminId, Long blockId, ReviewScheduleBlockRequest request) {
        ScheduleBlock block = scheduleBlockRepository.findById(blockId)
            .orElseThrow(() -> new ResourceNotFoundException("scheduleBlock.notFound", "Schedule block not found"));
        if (block.getStatus() != ScheduleBlockStatus.PENDING) {
            throw new BusinessRuleException("scheduleBlock.notPending", "Schedule block is no longer pending");
        }
        User admin = userRepository.findById(adminId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Admin not found"));

        block.setStatus(ScheduleBlockStatus.REJECTED);
        block.setReviewedBy(admin);
        block.setReviewedAt(LocalDateTime.now());
        block.setReviewNotes(request != null && request.getReviewNotes() != null ? request.getReviewNotes().trim() : null);
        ScheduleBlock saved = scheduleBlockRepository.save(block);
        notificationService.notify(
            saved.getDoctor(),
            NotificationType.BLOCK_REJECTED,
            "Bloqueo de agenda rechazado",
            "Tu solicitud de bloqueo del " + saved.getStartDate() + " al " + saved.getEndDate() + " fue rechazada.",
            "/medical-staff/all-appointments"
        );
        return toDtoWithAffectedCount(saved);
    }

    public static boolean matchesBlock(ScheduleBlock block, LocalDate date, LocalTime time) {
        if (date.isBefore(block.getStartDate()) || date.isAfter(block.getEndDate())) {
            return false;
        }
        if (block.getStartTime() == null || block.getEndTime() == null) {
            return true;
        }
        return !time.isBefore(block.getStartTime()) && time.isBefore(block.getEndTime());
    }

    private ScheduleBlockDto toDtoWithAffectedCount(ScheduleBlock block) {
        List<Appointment> overlapping = appointmentRepository.findByDoctorIdAndDateBetweenAndStatusIn(
            block.getDoctor().getId(),
            block.getStartDate(),
            block.getEndDate(),
            AFFECTED_SCHEDULED_STATUSES,
            SORT_DATE_TIME_ASC
        );
        long count = overlapping.stream()
            .filter(a -> matchesBlock(block, a.getDate(), a.getTime()))
            .count();
        return catalogMapper.toBlockDto(block, count);
    }
}
