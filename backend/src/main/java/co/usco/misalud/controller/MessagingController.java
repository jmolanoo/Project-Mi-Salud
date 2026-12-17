package co.usco.misalud.controller;

import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.dto.request.CreateMessageThreadRequest;
import co.usco.misalud.dto.request.ReplyMessageRequest;
import co.usco.misalud.dto.response.MessageThreadDetailDto;
import co.usco.misalud.dto.response.MessageThreadSummaryDto;
import co.usco.misalud.dto.response.UserSummaryDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.security.SecurityUtils;
import co.usco.misalud.service.MessagingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/messages")
@RequiredArgsConstructor
public class MessagingController {

    private final MessagingService messagingService;

    @GetMapping("/doctors")
    public ResponseEntity<List<UserSummaryDto>> getDoctors() {
        return ResponseEntity.ok(messagingService.getAvailableDoctors());
    }

    @GetMapping("/threads")
    public ResponseEntity<List<MessageThreadSummaryDto>> getThreads() {
        return ResponseEntity.ok(
            messagingService.getThreads(SecurityUtils.getCurrentUserId(), SecurityUtils.getCurrentUserRole())
        );
    }

    @PostMapping("/threads")
    public ResponseEntity<MessageThreadDetailDto> createThread(@Valid @RequestBody CreateMessageThreadRequest request) {
        if (SecurityUtils.getCurrentUserRole() != RoleName.ROLE_PATIENT) {
            throw new BusinessRuleException("message.patientOnlyCreate", "Only patients can initiate support/clinical threads");
        }
        return ResponseEntity.ok(messagingService.createThread(SecurityUtils.getCurrentUserId(), request));
    }

    @GetMapping("/threads/{id}")
    public ResponseEntity<MessageThreadDetailDto> getThreadDetail(@PathVariable Long id) {
        return ResponseEntity.ok(
            messagingService.getThreadDetail(SecurityUtils.getCurrentUserId(), SecurityUtils.getCurrentUserRole(), id)
        );
    }

    @PostMapping("/threads/{id}/reply")
    public ResponseEntity<MessageThreadDetailDto> reply(
        @PathVariable Long id,
        @Valid @RequestBody ReplyMessageRequest request
    ) {
        return ResponseEntity.ok(
            messagingService.reply(SecurityUtils.getCurrentUserId(), SecurityUtils.getCurrentUserRole(), id, request)
        );
    }

    @PostMapping("/threads/{id}/close")
    public ResponseEntity<MessageThreadSummaryDto> closeThread(@PathVariable Long id) {
        return ResponseEntity.ok(
            messagingService.closeThread(SecurityUtils.getCurrentUserId(), SecurityUtils.getCurrentUserRole(), id)
        );
    }
}
