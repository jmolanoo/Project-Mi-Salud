package co.usco.misalud.dto.response;

import java.time.LocalDateTime;

public record AuditLogDto(
    Long id,
    Long userId,
    String userFullName,
    String role,
    String action,
    String resourceType,
    String resourceId,
    String httpMethod,
    String requestPath,
    String ipAddress,
    Integer httpStatus,
    LocalDateTime timestamp
) {
}
