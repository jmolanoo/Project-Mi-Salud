package co.usco.misalud.dto.response;

import java.time.LocalDateTime;

public record FamilyDelegationDto(
    Long id,
    UserSummaryDto grantor,
    UserSummaryDto delegate,
    String relationship,
    boolean active,
    LocalDateTime createdAt
) {
}
