package co.usco.misalud.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderItemRequest {

    @NotBlank(message = "validation.itemName.required")
    private String itemName;

    private String code;
    private String dosage;
    private String route;
    private String frequency;
    private String duration;
    private Integer quantity;
    private String instructions;
}
