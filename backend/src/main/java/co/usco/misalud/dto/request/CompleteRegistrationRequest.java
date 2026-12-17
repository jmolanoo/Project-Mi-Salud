package co.usco.misalud.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CompleteRegistrationRequest {

    @NotBlank(message = "validation.documentType.required")
    private String documentType;

    @NotBlank(message = "validation.documentNumber.required")
    private String documentNumber;

    @NotBlank(message = "validation.code.required")
    private String code;

    @NotBlank(message = "validation.password.required")
    @Size(min = 4, message = "validation.password.minLength")
    private String password;

    @NotBlank(message = "validation.confirmPassword.required")
    private String confirmPassword;
}
