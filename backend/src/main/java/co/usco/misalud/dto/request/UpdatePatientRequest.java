package co.usco.misalud.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdatePatientRequest {

    @NotBlank(message = "validation.email.required")
    @Email(message = "validation.email.invalid")
    private String email;

    @NotBlank(message = "validation.phoneNumber.required")
    private String phoneNumber;

    @NotBlank(message = "validation.address.required")
    private String address;

    @NotBlank(message = "validation.department.required")
    private String department;

    @NotBlank(message = "validation.city.required")
    private String city;
}
