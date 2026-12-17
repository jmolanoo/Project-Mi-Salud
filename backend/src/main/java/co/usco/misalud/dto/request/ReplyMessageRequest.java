package co.usco.misalud.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReplyMessageRequest {

    @NotBlank(message = "validation.body.required")
    @Size(max = 2000)
    private String body;
}
