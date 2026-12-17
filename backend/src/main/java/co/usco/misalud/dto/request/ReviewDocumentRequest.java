package co.usco.misalud.dto.request;

import co.usco.misalud.domain.enums.ResultClinicalStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReviewDocumentRequest {

    @NotNull(message = "validation.clinicalStatus.required")
    private ResultClinicalStatus clinicalStatus;

    @Size(max = 1500)
    private String doctorComment;
}
