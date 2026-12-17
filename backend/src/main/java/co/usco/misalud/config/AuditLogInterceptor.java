package co.usco.misalud.config;

import co.usco.misalud.security.CustomUserDetails;
import co.usco.misalud.service.AuditLogService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
@RequiredArgsConstructor
public class AuditLogInterceptor implements HandlerInterceptor {

    private static final List<String> AUDITED_MARKERS = List.of(
        "/auth/login",
        "/auth/logout",
        "/auth/refresh",
        "/history",
        "/encounter",
        "/documents",
        "/pdf",
        "/fhir",
        "/orders",
        "/authorizations",
        "/patients",
        "/users",
        "/staff",
        "/schedule-blocks",
        "/messages",
        "/delegations"
    );

    private static final Pattern ID_PATTERN = Pattern.compile("/(\\d+)(?=/|$)");

    private final AuditLogService auditLogService;

    @Override
    public void afterCompletion(
        HttpServletRequest request,
        HttpServletResponse response,
        Object handler,
        Exception ex
    ) {
        String path = request.getRequestURI();
        if (path == null || !path.startsWith("/api/v1/") || "OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return;
        }
        boolean shouldAudit = AUDITED_MARKERS.stream().anyMatch(path::contains);
        if (!shouldAudit) {
            return;
        }

        Long userId = null;
        String userFullName = "Anonymous";
        String role = "ANONYMOUS";

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof CustomUserDetails principal) {
            userId = principal.getUserId();
            userFullName = principal.getUsername();
            role = principal.getRole() != null ? principal.getRole().name() : "AUTHENTICATED";
        }

        String resourceType = resolveResourceType(path);
        String action = request.getMethod().toUpperCase() + "_" + resourceType;
        String resourceId = extractFirstId(path);
        String ip = resolveClientIp(request);

        auditLogService.record(
            userId,
            userFullName,
            role,
            action,
            resourceType,
            resourceId,
            request.getMethod(),
            path,
            ip,
            response.getStatus()
        );
    }

    private String resolveResourceType(String path) {
        if (path.contains("/auth/")) return "AUTH_SESSION";
        if (path.contains("/encounter")) return "CLINICAL_ENCOUNTER";
        if (path.contains("/fhir")) return "FHIR_BUNDLE";
        if (path.contains("/pdf")) return "OFFICIAL_PDF";
        if (path.contains("/documents")) return "DOCUMENT";
        if (path.contains("/history")) return "CLINICAL_HISTORY";
        if (path.contains("/orders") || path.contains("/authorizations")) return "ORDER_AUTHORIZATION";
        if (path.contains("/patients")) return "PATIENT_RECORD";
        if (path.contains("/schedule-blocks")) return "SCHEDULE_BLOCK";
        if (path.contains("/messages")) return "SECURE_MESSAGE";
        if (path.contains("/delegations")) return "FAMILY_DELEGATION";
        if (path.contains("/users") || path.contains("/staff")) return "USER_ACCOUNT";
        return "API_RESOURCE";
    }

    private String extractFirstId(String path) {
        Matcher m = ID_PATTERN.matcher(path);
        return m.find() ? m.group(1) : null;
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
