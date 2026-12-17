package co.usco.misalud.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegisterPatientRequest {

    @NotBlank(message = "validation.firstName.required")
    private String firstName;

    @NotBlank(message = "validation.lastName.required")
    private String lastName;

    @NotBlank(message = "validation.documentType.required")
    private String documentType;

    @NotBlank(message = "validation.documentNumber.required")
    private String documentNumber;

    @NotBlank(message = "validation.gender.required")
    private String gender;

    @NotBlank(message = "validation.phoneNumber.required")
    private String phoneNumber;

    @NotBlank(message = "validation.email.required")
    @Email(message = "validation.email.invalid")
    private String email;

    @NotBlank(message = "validation.address.required")
    private String address;

    @NotBlank(message = "validation.department.required")
    private String department;

    @NotBlank(message = "validation.city.required")
    private String city;

    private String password;
}
