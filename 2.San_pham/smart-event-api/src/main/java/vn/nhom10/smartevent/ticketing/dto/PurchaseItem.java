package vn.nhom10.smartevent.ticketing.dto;

/**
 * One line of {@code POST /orders/purchase} (FE {@code PurchaseInput.items[]}). Checked by {@code PurchaseService}
 * so the errors keep the mock wording.
 *
 * @param ticketTypeId ticket type to buy
 * @param qty positive number of tickets
 */
public record PurchaseItem(String ticketTypeId, Integer qty) {}
