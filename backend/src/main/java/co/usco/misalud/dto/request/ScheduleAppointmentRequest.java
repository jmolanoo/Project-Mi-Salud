package co.usco.misalud.dto.request;

import co.usco.misalud.domain.enums.AppointmentModality;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ScheduleAppointmentRequest {

    @NotNull(message = "validation.appointmentId.required")
    private Long appointmentId;

    private Long orderId;

    private AppointmentModality modality;

    private Long clinicLocationId;

    public ScheduleAppointmentRequest(Long appointmentId, Long orderId) {
        this.appointmentId = appointmentId;
        this.orderId = orderId;
    }
}
