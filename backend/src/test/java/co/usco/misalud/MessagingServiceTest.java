package co.usco.misalud;

import co.usco.misalud.domain.entity.MessageThread;
import co.usco.misalud.domain.entity.SecureMessage;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.MessageCategory;
import co.usco.misalud.domain.enums.MessageThreadStatus;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.dto.request.CreateMessageThreadRequest;
import co.usco.misalud.dto.request.ReplyMessageRequest;
import co.usco.misalud.dto.response.MessageThreadDetailDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.MessageThreadRepository;
import co.usco.misalud.repository.SecureMessageRepository;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.service.MessagingService;
import co.usco.misalud.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MessagingServiceTest {

    @Mock
    private MessageThreadRepository threadRepository;
    @Mock
    private SecureMessageRepository messageRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private NotificationService notificationService;

    @Spy
    private UserMapper userMapper = new UserMapper();

    @InjectMocks
    private MessagingService messagingService;

    @Test
    void createAndReplyTransitionStatusOpenToAnswered() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).firstName("Jorge").lastName("Ramirez").build();

        MessageThread thread = MessageThread.builder()
            .id(10L).patient(patient).assignedStaff(doctor)
            .category(MessageCategory.CLINICAL_QUESTION).subject("Duda dosis")
            .status(MessageThreadStatus.OPEN).estimatedResponseHours(24)
            .createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(userRepository.findById(2L)).thenReturn(Optional.of(doctor));
        when(threadRepository.save(any(MessageThread.class))).thenReturn(thread);
        when(messageRepository.save(any(SecureMessage.class))).thenAnswer(inv -> {
            SecureMessage m = inv.getArgument(0);
            m.setId(50L);
            return m;
        });

        MessageThreadDetailDto created = messagingService.createThread(
            1L,
            new CreateMessageThreadRequest(MessageCategory.CLINICAL_QUESTION, 2L, "Duda dosis", "Puedo tomar con agua?")
        );
        assertThat(created.thread().status()).isEqualTo(MessageThreadStatus.OPEN);
        assertThat(created.thread().estimatedResponseHours()).isEqualTo(24);

        when(threadRepository.findWithDetailsById(10L)).thenReturn(Optional.of(thread));
        when(messageRepository.findByThreadIdOrderByCreatedAtAsc(10L)).thenReturn(List.of());
        MessageThreadDetailDto answered = messagingService.reply(2L, RoleName.ROLE_MEDICAL_STAFF, 10L, new ReplyMessageRequest("Sí, con agua."));
        assertThat(answered.thread().status()).isEqualTo(MessageThreadStatus.ANSWERED);

        assertThatThrownBy(() -> messagingService.getThreadDetail(99L, RoleName.ROLE_PATIENT, 10L))
            .isInstanceOf(BusinessRuleException.class);
    }
}
