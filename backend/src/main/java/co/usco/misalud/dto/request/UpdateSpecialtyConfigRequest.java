package co.usco.misalud.dto.request;

import co.usco.misalud.domain.enums.AppointmentPlace;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateSpecialtyConfigRequest {

    @NotBlank(message = "validation.name.required")
    private String nameEs;

    @NotBlank(message = "validation.name.required")
    private String nameEn;

    @NotBlank(message = "validation.name.required")
    private String namePt;

    private boolean requiresOrder;

    @NotNull(message = "validation.slotDuration.required")
    @Min(10)
    @Max(120)
    private Integer slotDurationMinutes;

    private boolean telemedicineAllowed;

    @NotNull(message = "validation.placeType.required")
    private AppointmentPlace defaultPlace;

    private boolean active = true;
}
