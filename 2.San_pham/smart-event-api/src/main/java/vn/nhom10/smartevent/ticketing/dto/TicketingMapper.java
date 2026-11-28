package vn.nhom10.smartevent.ticketing.dto;

import java.util.List;
import vn.nhom10.smartevent.ticketing.DiscountCodeFields;
import vn.nhom10.smartevent.ticketing.OrderFields;
import vn.nhom10.smartevent.ticketing.OrderItem;
import vn.nhom10.smartevent.ticketing.PurchaseOrder;
import vn.nhom10.smartevent.ticketing.TicketFields;
import vn.nhom10.smartevent.ticketing.TicketTypeFields;

/** Maps ticketing entities and list projection rows to their FE-shaped responses. */
public final class TicketingMapper {

    private TicketingMapper() {}

    /**
     * Maps a ticket.
     *
     * @param ticket entity or projection row
     * @return response
     */
    public static TicketResponse toResponse(TicketFields ticket) {
        return new TicketResponse(
                ticket.getId(),
                ticket.getCode(),
                ticket.getEventId(),
                ticket.getTicketTypeId(),
                ticket.getAttendeeId(),
                ticket.getOrderId(),
                ticket.getStatus(),
                ticket.getNfcUid());
    }

    /**
     * Maps a ticket type.
     *
     * @param type entity or projection row
     * @return response
     */
    public static TicketTypeResponse toResponse(TicketTypeFields type) {
        return new TicketTypeResponse(
                type.getId(),
                type.getEventId(),
                type.getName(),
                type.getPrice(),
                type.getQuota(),
                type.getSold(),
                type.getSalesStart(),
                type.getSalesEnd());
    }

    /**
     * Maps a discount code.
     *
     * @param code entity or projection row
     * @return response
     */
    public static DiscountCodeResponse toResponse(DiscountCodeFields code) {
        return new DiscountCodeResponse(
                code.getId(),
                code.getEventId(),
                code.getCode(),
                code.getPercent(),
                code.getUsageLimit(),
                code.getUsed());
    }

    /**
     * Maps an order with its lines (passed separately: entity collection or batch-loaded rows).
     *
     * @param order entity or projection row
     * @param items lines in stored order
     * @return response
     */
    public static OrderResponse toResponse(OrderFields order, List<OrderItemResponse> items) {
        return new OrderResponse(
                order.getId(),
                order.getEventId(),
                order.getAttendeeId(),
                items,
                order.getDiscountCode(),
                order.getTotal(),
                order.getStatus(),
                order.getCreatedAt());
    }

    /**
     * Maps an order entity with its embedded lines.
     *
     * @param order entity
     * @return response
     */
    public static OrderResponse toResponse(PurchaseOrder order) {
        return toResponse(
                order,
                order.getItems().stream().map(TicketingMapper::toResponse).toList());
    }

    /**
     * Maps an embedded order line.
     *
     * @param item order line
     * @return response
     */
    public static OrderItemResponse toResponse(OrderItem item) {
        return new OrderItemResponse(item.getTicketTypeId(), item.getQty(), item.getUnitPrice());
    }
}
