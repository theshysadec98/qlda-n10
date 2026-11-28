package vn.nhom10.smartevent.ticketing.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;
import java.util.List;
import vn.nhom10.smartevent.ticketing.OrderStatus;

/**
 * FE {@code Order} ({@code src/domain/ticket.ts}); {@code discountCode} is omitted when no code was applied.
 *
 * @param id order id
 * @param eventId event id
 * @param attendeeId buyer attendee id
 * @param items order lines in purchase order
 * @param discountCode applied code as stored (e.g. {@code TECH20}) or null
 * @param total total in VND after discount
 * @param status payment status
 * @param createdAt creation time
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record OrderResponse(
        String id,
        String eventId,
        String attendeeId,
        List<OrderItemResponse> items,
        String discountCode,
        long total,
        OrderStatus status,
        Instant createdAt) {}
