package co.usco.misalud.dto.request;

import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.PreferredTimeOfDay;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateWaitlistRequest {

    @NotNull(message = "validation.specialty.required")
    private MedicalSpecialty specialty;

    private AppointmentModality preferredModality = AppointmentModality.IN_PERSON;

    private PreferredTimeOfDay preferredTimeOfDay = PreferredTimeOfDay.ANY;

    @Size(max = 400, message = "validation.notes.tooLong")
    private String notes;
}
