package co.usco.misalud.service;

import co.usco.misalud.domain.entity.AuditLog;
import co.usco.misalud.dto.response.AuditLogDto;
import co.usco.misalud.dto.response.PageResponse;
import co.usco.misalud.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    @Transactional
    public void record(
        Long userId,
        String userFullName,
        String role,
        String action,
        String resourceType,
        String resourceId,
        String httpMethod,
        String requestPath,
        String ipAddress,
        Integer httpStatus
    ) {
        try {
            auditLogRepository.save(AuditLog.builder()
                .userId(userId)
                .userFullName(truncate(userFullName, 150))
                .role(truncate(role, 40))
                .action(truncate(action, 80))
                .resourceType(truncate(resourceType, 60))
                .resourceId(truncate(resourceId, 60))
                .httpMethod(truncate(httpMethod, 10))
                .requestPath(truncate(requestPath, 300))
                .ipAddress(truncate(ipAddress, 64))
                .httpStatus(httpStatus)
                .timestamp(LocalDateTime.now())
                .build());
        } catch (Exception ex) {
            log.warn("Audit log write skipped: {}", ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditLogDto> getLogs(String action, String resourceType, Long userId, int page, int size) {
        Page<AuditLogDto> result = auditLogRepository
            .searchLogs(action, resourceType, userId, PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size))))
            .map(a -> new AuditLogDto(
                a.getId(),
                a.getUserId(),
                a.getUserFullName(),
                a.getRole(),
                a.getAction(),
                a.getResourceType(),
                a.getResourceId(),
                a.getHttpMethod(),
                a.getRequestPath(),
                a.getIpAddress(),
                a.getHttpStatus(),
                a.getTimestamp()
            ));
        return new PageResponse<>(
            result.getContent(),
            result.getNumber(),
            result.getTotalPages(),
            result.getTotalElements(),
            result.getSize()
        );
    }

    private String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max);
    }
}
