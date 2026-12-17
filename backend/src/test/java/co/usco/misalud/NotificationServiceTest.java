package co.usco.misalud;

import co.usco.misalud.domain.entity.Notification;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.NotificationType;
import co.usco.misalud.dto.response.NotificationCenterResponse;
import co.usco.misalud.dto.response.NotificationDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.NotificationRepository;
import co.usco.misalud.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;
    @Mock
    private AppointmentRepository appointmentRepository;

    @InjectMocks
    private NotificationService notificationService;

    @Test
    void getCenter_returnsUnreadCountAndLatestNotifications() {
        User recipient = User.builder().id(1L).build();
        Notification n = Notification.builder()
            .id(10L)
            .recipient(recipient)
            .type(NotificationType.ORDER_AUTHORIZED)
            .title("Orden autorizada")
            .message("Tu orden #4 fue autorizada.")
            .linkPath("/patient/authorizations")
            .readFlag(false)
            .createdAt(LocalDateTime.now())
            .build();

        when(notificationRepository.countByRecipientIdAndReadFlagFalse(1L)).thenReturn(1L);
        when(notificationRepository.findTop30ByRecipientIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(n));

        NotificationCenterResponse center = notificationService.getCenter(1L);
        assertThat(center.unreadCount()).isEqualTo(1L);
        assertThat(center.notifications()).hasSize(1);
        assertThat(center.notifications().get(0).read()).isFalse();
    }

    @Test
    void markRead_wrongOwner_throwsBusinessRuleException() {
        User owner = User.builder().id(1L).build();
        Notification n = Notification.builder().id(10L).recipient(owner).readFlag(false).build();
        when(notificationRepository.findById(10L)).thenReturn(Optional.of(n));

        assertThatThrownBy(() -> notificationService.markRead(99L, 10L))
            .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void markReadAndMarkAllRead_updatesReadFlags() {
        User owner = User.builder().id(1L).build();
        Notification n = Notification.builder()
            .id(10L)
            .recipient(owner)
            .type(NotificationType.APPOINTMENT_BOOKED)
            .title("Cita")
            .message("Agendada")
            .readFlag(false)
            .createdAt(LocalDateTime.now())
            .build();

        when(notificationRepository.findById(10L)).thenReturn(Optional.of(n));
        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> inv.getArgument(0));
        when(notificationRepository.findByRecipientIdAndReadFlagFalse(1L)).thenReturn(List.of(n));

        NotificationDto dto = notificationService.markRead(1L, 10L);
        assertThat(dto.read()).isTrue();

        n.setReadFlag(false);
        notificationService.markAllRead(1L);
        assertThat(n.isReadFlag()).isTrue();
        verify(notificationRepository).saveAll(List.of(n));
    }
}
