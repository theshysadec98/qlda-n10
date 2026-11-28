package vn.nhom10.smartevent.ticketing;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** One line of an order (stored in {@code order_item}, owned by {@link PurchaseOrder}). */
@Embeddable
public class OrderItem {

    @Column(name = "ticket_type_id", nullable = false)
    private String ticketTypeId;

    @Column(name = "qty", nullable = false)
    private int qty;

    @Column(name = "unit_price", nullable = false)
    private long unitPrice;

    /** Required by JPA. */
    protected OrderItem() {}

    /**
     * Creates an order line.
     *
     * @param ticketTypeId purchased ticket type
     * @param qty number of tickets (positive)
     * @param unitPrice price of one ticket in VND at purchase time
     */
    public OrderItem(String ticketTypeId, int qty, long unitPrice) {
        this.ticketTypeId = ticketTypeId;
        this.qty = qty;
        this.unitPrice = unitPrice;
    }

    /** Returns the ticket type id. */
    public String getTicketTypeId() {
        return ticketTypeId;
    }

    /** Returns the quantity. */
    public int getQty() {
        return qty;
    }

    /** Returns the unit price in VND. */
    public long getUnitPrice() {
        return unitPrice;
    }
}
