package vn.nhom10.smartevent.ticketing.dto;

/**
 * FE {@code OrderItem} ({@code src/domain/ticket.ts}).
 *
 * @param ticketTypeId purchased ticket type
 * @param qty number of tickets
 * @param unitPrice price of one ticket in VND at purchase time
 */
public record OrderItemResponse(String ticketTypeId, int qty, long unitPrice) {}
