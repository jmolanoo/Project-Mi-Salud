package co.usco.misalud.dto.response;

public record OrderItemDto(
    Long id,
    String itemName,
    String code,
    String dosage,
    String route,
    String frequency,
    String duration,
    Integer quantity,
    String instructions
) {
}
