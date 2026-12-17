package co.usco.misalud.dto.request;

import co.usco.misalud.domain.enums.OrderType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateOrderRequest {

    @NotNull(message = "validation.orderType.required")
    private OrderType orderType;

    private String description;

    private boolean sendDirectlyToAuthorization = true;

    @Valid
    private List<OrderItemRequest> items;
}
