package co.usco.misalud.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChangePasswordRequest {

    @NotBlank(message = "validation.currentPassword.required")
    private String currentPassword;

    @NotBlank(message = "validation.password.required")
    @Size(min = 4, message = "validation.password.minLength")
    private String newPassword;

    @NotBlank(message = "validation.confirmPassword.required")
    private String confirmPassword;
}
