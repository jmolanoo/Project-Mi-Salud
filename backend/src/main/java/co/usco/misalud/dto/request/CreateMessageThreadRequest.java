package co.usco.misalud.dto.request;

import co.usco.misalud.domain.enums.MessageCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateMessageThreadRequest {

    @NotNull(message = "validation.category.required")
    private MessageCategory category;

    private Long assignedStaffId;

    @NotBlank(message = "validation.subject.required")
    @Size(max = 180)
    private String subject;

    @NotBlank(message = "validation.body.required")
    @Size(max = 2000)
    private String body;
}
