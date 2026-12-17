package co.usco.misalud.dto.response;

import java.util.List;

public record PatientDelegationsResponse(
    List<FamilyDelegationDto> grantedToOthers,
    List<FamilyDelegationDto> delegatedToMe
) {
}
