package co.usco.misalud.service;

import co.usco.misalud.domain.entity.MessageThread;
import co.usco.misalud.domain.entity.SecureMessage;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.MessageCategory;
import co.usco.misalud.domain.enums.MessageThreadStatus;
import co.usco.misalud.domain.enums.NotificationType;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.dto.request.CreateMessageThreadRequest;
import co.usco.misalud.dto.request.ReplyMessageRequest;
import co.usco.misalud.dto.response.MessageThreadDetailDto;
import co.usco.misalud.dto.response.MessageThreadSummaryDto;
import co.usco.misalud.dto.response.SecureMessageDto;
import co.usco.misalud.dto.response.UserSummaryDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.MessageThreadRepository;
import co.usco.misalud.repository.SecureMessageRepository;
import co.usco.misalud.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MessagingService {

    private final MessageThreadRepository threadRepository;
    private final SecureMessageRepository messageRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final UserMapper userMapper;

    @Transactional(readOnly = true)
    public List<UserSummaryDto> getAvailableDoctors() {
        return userRepository.findByRolesRoleName(RoleName.ROLE_MEDICAL_STAFF)
            .stream()
            .filter(User::isUserActive)
            .map(userMapper::toSummary)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<MessageThreadSummaryDto> getThreads(Long userId, RoleName role) {
        List<MessageThread> threads = switch (role) {
            case ROLE_PATIENT -> threadRepository.findByPatientIdOrderByUpdatedAtDesc(userId);
            case ROLE_MEDICAL_STAFF -> threadRepository.findByAssignedStaffIdOrderByUpdatedAtDesc(userId);
            case ROLE_SUPPORT_STAFF -> threadRepository.findByCategoryInOrderByUpdatedAtDesc(
                List.of(MessageCategory.AUTHORIZATION_INQUIRY, MessageCategory.ADMINISTRATIVE_SUPPORT)
            );
            case ROLE_ADMIN -> threadRepository.findAllByOrderByUpdatedAtDesc();
        };
        return threads.stream().map(this::toSummary).toList();
    }

    @Transactional
    public MessageThreadDetailDto createThread(Long patientId, CreateMessageThreadRequest request) {
        User patient = userRepository.findById(patientId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Patient not found"));

        User assignedStaff = null;
        if (request.getAssignedStaffId() != null) {
            assignedStaff = userRepository.findById(request.getAssignedStaffId())
                .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Staff user not found"));
        }

        LocalDateTime now = LocalDateTime.now();
        int slaHours = request.getCategory() == MessageCategory.CLINICAL_QUESTION ? 24 : 12;

        MessageThread thread = threadRepository.save(MessageThread.builder()
            .patient(patient)
            .assignedStaff(assignedStaff)
            .category(request.getCategory())
            .subject(request.getSubject().trim())
            .status(MessageThreadStatus.OPEN)
            .estimatedResponseHours(slaHours)
            .createdAt(now)
            .updatedAt(now)
            .build());

        SecureMessage firstMsg = messageRepository.save(SecureMessage.builder()
            .thread(thread)
            .sender(patient)
            .body(request.getBody().trim())
            .createdAt(now)
            .build());

        if (assignedStaff != null) {
            notificationService.notify(
                assignedStaff,
                NotificationType.MESSAGE_RECEIVED,
                "Nuevo mensaje de paciente",
                "Asunto: " + thread.getSubject(),
                "/messages"
            );
        }

        return new MessageThreadDetailDto(toSummary(thread), List.of(toMessageDto(firstMsg)));
    }

    @Transactional(readOnly = true)
    public MessageThreadDetailDto getThreadDetail(Long userId, RoleName role, Long threadId) {
        MessageThread thread = threadRepository.findWithDetailsById(threadId)
            .orElseThrow(() -> new ResourceNotFoundException("message.threadNotFound", "Message thread not found"));
        assertCanAccessThread(userId, role, thread);

        List<SecureMessageDto> messages = messageRepository.findByThreadIdOrderByCreatedAtAsc(threadId)
            .stream()
            .map(this::toMessageDto)
            .toList();
        return new MessageThreadDetailDto(toSummary(thread), messages);
    }

    @Transactional
    public MessageThreadDetailDto reply(Long userId, RoleName role, Long threadId, ReplyMessageRequest request) {
        MessageThread thread = threadRepository.findWithDetailsById(threadId)
            .orElseThrow(() -> new ResourceNotFoundException("message.threadNotFound", "Message thread not found"));
        assertCanAccessThread(userId, role, thread);

        if (thread.getStatus() == MessageThreadStatus.CLOSED) {
            throw new BusinessRuleException("message.threadClosed", "This thread is already closed");
        }

        User sender = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "User not found"));

        LocalDateTime now = LocalDateTime.now();
        messageRepository.save(SecureMessage.builder()
            .thread(thread)
            .sender(sender)
            .body(request.getBody().trim())
            .createdAt(now)
            .build());

        if (role == RoleName.ROLE_PATIENT) {
            thread.setStatus(MessageThreadStatus.OPEN);
            if (thread.getAssignedStaff() != null) {
                notificationService.notify(
                    thread.getAssignedStaff(),
                    NotificationType.MESSAGE_RECEIVED,
                    "Nueva respuesta en mensajería",
                    "Asunto: " + thread.getSubject(),
                    "/messages"
                );
            }
        } else {
            thread.setStatus(MessageThreadStatus.ANSWERED);
            if (thread.getAssignedStaff() == null) {
                thread.setAssignedStaff(sender);
            }
            notificationService.notify(
                thread.getPatient(),
                NotificationType.MESSAGE_RECEIVED,
                "Respuesta a tu consulta",
                "Tienes una respuesta en el hilo: " + thread.getSubject(),
                "/messages"
            );
        }
        thread.setUpdatedAt(now);
        threadRepository.save(thread);

        return getThreadDetail(userId, role, threadId);
    }

    @Transactional
    public MessageThreadSummaryDto closeThread(Long userId, RoleName role, Long threadId) {
        MessageThread thread = threadRepository.findWithDetailsById(threadId)
            .orElseThrow(() -> new ResourceNotFoundException("message.threadNotFound", "Message thread not found"));
        assertCanAccessThread(userId, role, thread);
        thread.setStatus(MessageThreadStatus.CLOSED);
        thread.setUpdatedAt(LocalDateTime.now());
        return toSummary(threadRepository.save(thread));
    }

    private void assertCanAccessThread(Long userId, RoleName role, MessageThread thread) {
        if (role == RoleName.ROLE_ADMIN) {
            return;
        }
        if (role == RoleName.ROLE_PATIENT && thread.getPatient().getId().equals(userId)) {
            return;
        }
        if (role == RoleName.ROLE_MEDICAL_STAFF && thread.getAssignedStaff() != null
            && thread.getAssignedStaff().getId().equals(userId)) {
            return;
        }
        if (role == RoleName.ROLE_SUPPORT_STAFF && thread.getCategory() != MessageCategory.CLINICAL_QUESTION) {
            return;
        }
        throw new BusinessRuleException("message.accessDenied", "Not authorized to access this conversation");
    }

    private MessageThreadSummaryDto toSummary(MessageThread t) {
        long count = messageRepository.countByThreadId(t.getId());
        return new MessageThreadSummaryDto(
            t.getId(),
            userMapper.toSummary(t.getPatient()),
            userMapper.toSummary(t.getAssignedStaff()),
            t.getCategory(),
            t.getSubject(),
            t.getStatus(),
            t.getEstimatedResponseHours(),
            t.getCreatedAt(),
            t.getUpdatedAt(),
            count
        );
    }

    private SecureMessageDto toMessageDto(SecureMessage m) {
        return new SecureMessageDto(
            m.getId(),
            m.getThread().getId(),
            userMapper.toSummary(m.getSender()),
            m.getBody(),
            m.getCreatedAt()
        );
    }
}
