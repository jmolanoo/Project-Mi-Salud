package co.usco.misalud.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReviewScheduleBlockRequest {

    @Size(max = 500, message = "validation.reviewNotes.tooLong")
    private String reviewNotes;
}
