package co.usco.misalud.dto.response;

import java.time.Instant;
import java.util.Map;

public record ApiErrorResponse(
    int status,
    String code,
    String message,
    Instant timestamp,
    Map<String, String> fieldErrors
) {
    public ApiErrorResponse(int status, String code, String message) {
        this(status, code, message, Instant.now(), null);
    }

    public ApiErrorResponse(int status, String code, String message, Map<String, String> fieldErrors) {
        this(status, code, message, Instant.now(), fieldErrors);
    }
}
