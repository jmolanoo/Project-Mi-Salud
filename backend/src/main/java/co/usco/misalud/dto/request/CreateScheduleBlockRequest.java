package co.usco.misalud.dto.request;

import co.usco.misalud.domain.enums.ScheduleBlockType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateScheduleBlockRequest {

    @NotNull(message = "validation.startDate.required")
    private LocalDate startDate;

    @NotNull(message = "validation.endDate.required")
    private LocalDate endDate;

    private LocalTime startTime;

    private LocalTime endTime;

    @NotNull(message = "validation.blockType.required")
    private ScheduleBlockType blockType;

    @NotBlank(message = "validation.reason.required")
    @Size(max = 500, message = "validation.reason.tooLong")
    private String reason;
}
