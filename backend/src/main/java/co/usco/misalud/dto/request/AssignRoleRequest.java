package co.usco.misalud.dto.request;

import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.RoleName;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AssignRoleRequest {

    @NotNull(message = "validation.role.required")
    private RoleName newRole;

    private MedicalSpecialty medicalSpecialty;
    private String horaryStart;
    private String horaryEnd;
}
