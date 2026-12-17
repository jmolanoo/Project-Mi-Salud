package co.usco.misalud.dto.request;

import co.usco.misalud.domain.enums.AppointmentPlace;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SaveClinicLocationRequest {

    @NotBlank(message = "validation.code.required")
    private String code;

    @NotBlank(message = "validation.name.required")
    private String name;

    @NotBlank(message = "validation.address.required")
    private String address;

    @NotBlank(message = "validation.city.required")
    private String city;

    @NotBlank(message = "validation.phone.required")
    private String phone;

    @NotNull(message = "validation.placeType.required")
    private AppointmentPlace placeType;

    private Boolean active = true;
}
