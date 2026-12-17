package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.Notification;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.NotificationType;
import co.usco.misalud.dto.response.NotificationCenterResponse;
import co.usco.misalud.dto.response.NotificationDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    private final NotificationRepository notificationRepository;
    private final AppointmentRepository appointmentRepository;

    @Transactional
    public void notify(User recipient, NotificationType type, String title, String message, String linkPath) {
        if (recipient == null || recipient.getId() == null) {
            return;
        }
        try {
            notificationRepository.save(Notification.builder()
                .recipient(recipient)
                .type(type)
                .title(truncate(title, 150))
                .message(truncate(message, 500))
                .linkPath(truncate(linkPath, 200))
                .readFlag(false)
                .createdAt(LocalDateTime.now())
                .build());
        } catch (Exception ex) {
            log.warn("Could not save notification for user {}: {}", recipient.getId(), ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public NotificationCenterResponse getCenter(Long userId) {
        long unread = notificationRepository.countByRecipientIdAndReadFlagFalse(userId);
        List<NotificationDto> items = notificationRepository.findTop30ByRecipientIdOrderByCreatedAtDesc(userId)
            .stream()
            .map(this::toDto)
            .toList();
        return new NotificationCenterResponse(unread, items);
    }

    @Transactional
    public NotificationDto markRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
            .orElseThrow(() -> new ResourceNotFoundException("notification.notFound", "Notification not found"));
        if (!notification.getRecipient().getId().equals(userId)) {
            throw new BusinessRuleException("notification.notOwned", "Notification does not belong to current user");
        }
        if (!notification.isReadFlag()) {
            notification.setReadFlag(true);
            notification = notificationRepository.save(notification);
        }
        return toDto(notification);
    }

    @Transactional
    public void markAllRead(Long userId) {
        List<Notification> unread = notificationRepository.findByRecipientIdAndReadFlagFalse(userId);
        if (!unread.isEmpty()) {
            unread.forEach(n -> n.setReadFlag(true));
            notificationRepository.saveAll(unread);
        }
    }

    @Scheduled(cron = "0 0 8 * * ?")
    @Transactional
    public void sendUpcomingAppointmentReminders() {
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        List<Appointment> tomorrowAppts = appointmentRepository.findByDateAndStatus(tomorrow, AppointmentStatus.SCHEDULED);
        for (Appointment appt : tomorrowAppts) {
            if (appt.getPatient() == null) {
                continue;
            }
            String snippet = "#" + appt.getId();
            boolean alreadySent = notificationRepository.existsByRecipientIdAndTypeAndMessageContaining(
                appt.getPatient().getId(),
                NotificationType.APPOINTMENT_REMINDER,
                snippet
            );
            if (!alreadySent) {
                notify(
                    appt.getPatient(),
                    NotificationType.APPOINTMENT_REMINDER,
                    "Recordatorio de cita médica",
                    "Tienes una cita programada mañana (" + tomorrow + " " + appt.getTime().format(TIME_FMT) + ") [" + snippet + "].",
                    "/patient/appointments"
                );
            }
        }
    }

    private NotificationDto toDto(Notification n) {
        return new NotificationDto(
            n.getId(),
            n.getType(),
            n.getTitle(),
            n.getMessage(),
            n.getLinkPath(),
            n.isReadFlag(),
            n.getCreatedAt()
        );
    }

    private String truncate(String s, int maxLen) {
        if (s == null) return null;
        return s.length() <= maxLen ? s : s.substring(0, maxLen);
    }
}
