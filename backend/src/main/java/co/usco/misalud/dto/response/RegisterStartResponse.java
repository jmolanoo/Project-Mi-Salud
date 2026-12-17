package co.usco.misalud.dto.response;

public record RegisterStartResponse(
    String maskedEmail,
    String devCode
) {
}
