package co.usco.misalud.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegisterStartRequest {

    @NotBlank(message = "validation.documentType.required")
    private String documentType;

    @NotBlank(message = "validation.documentNumber.required")
    private String documentNumber;
}
