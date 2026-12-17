package co.usco.misalud.dto.request;

import co.usco.misalud.domain.enums.MedicalSpecialty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminUpdateUserRequest {

    @NotBlank(message = "validation.firstName.required")
    private String firstName;

    @NotBlank(message = "validation.lastName.required")
    private String lastName;

    @NotBlank(message = "validation.phone.required")
    private String phoneNumber;

    @NotBlank(message = "validation.email.required")
    @Email(message = "validation.email.invalid")
    private String email;

    private String address;
    private String department;
    private String city;
    private MedicalSpecialty medicalSpecialty;
    private String horaryStart;
    private String horaryEnd;
    private String medicalLicenseNumber;
    private Boolean userActive;
}
