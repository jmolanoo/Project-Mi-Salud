package co.usco.misalud.dto.response;

public record AuthResponse(
    String token,
    UserProfileDto user
) {
}
