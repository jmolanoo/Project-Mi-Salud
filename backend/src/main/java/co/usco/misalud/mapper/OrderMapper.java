package co.usco.misalud.mapper;

import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.entity.OrderItem;
import co.usco.misalud.dto.response.OrderDto;
import co.usco.misalud.dto.response.OrderItemDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class OrderMapper {

    private final UserMapper userMapper;

    public OrderDto toDto(Order order) {
        if (order == null) {
            return null;
        }
        List<OrderItemDto> itemDtos = order.getItems() == null
            ? List.of()
            : order.getItems().stream().map(this::toItemDto).toList();

        return new OrderDto(
            order.getId(),
            order.getOrderType(),
            order.getStatus(),
            order.getDescription(),
            order.getCreatedAt(),
            order.getAuthorizedAt(),
            order.getExpiresAt(),
            order.getDeliveredAt(),
            order.getRejectionReason(),
            order.getDeliveryNotes(),
            order.getSourceAppointment() != null ? order.getSourceAppointment().getId() : null,
            itemDtos,
            userMapper.toSummary(order.getDoctor()),
            userMapper.toSummary(order.getPatient()),
            userMapper.toSummary(order.getAuthorizedBy())
        );
    }

    public OrderItemDto toItemDto(OrderItem item) {
        return new OrderItemDto(
            item.getId(),
            item.getItemName(),
            item.getCode(),
            item.getDosage(),
            item.getRoute(),
            item.getFrequency(),
            item.getDuration(),
            item.getQuantity(),
            item.getInstructions()
        );
    }
}
