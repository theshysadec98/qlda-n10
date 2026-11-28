package vn.nhom10.smartevent.ticketing.dto;

import java.util.List;

/**
 * Result of {@code POST /orders/purchase}: FE {@code { order, tickets }}.
 *
 * @param order the paid order
 * @param tickets the issued tickets, in line order
 */
public record PurchaseResponse(OrderResponse order, List<TicketResponse> tickets) {}
