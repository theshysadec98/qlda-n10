package vn.nhom10.smartevent.ticketing;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link PurchaseOrder}. */
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, String> {

    /** Columns of an order list row (lines come from {@link #findItems}). */
    interface OrderRow extends OrderFields {}

    /** One order line together with the id of its order. */
    interface OrderItemRow {
        String getOrderId();

        String getTicketTypeId();

        int getQty();

        long getUnitPrice();
    }

    /**
     * Lists orders with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId event filter
     * @param attendeeId attendee filter
     * @return rows ordered by creation time (newest first), then id
     */
    @Query("""
            select o.id as id, o.eventId as eventId, o.attendeeId as attendeeId, o.discountCode as discountCode,
                   o.total as total, o.status as status, o.createdAt as createdAt
            from PurchaseOrder o
            where (:eventId is null or o.eventId = :eventId)
              and (:attendeeId is null or o.attendeeId = :attendeeId)
            order by o.createdAt desc, o.id
            """)
    List<OrderRow> findRows(@Param("eventId") String eventId, @Param("attendeeId") String attendeeId);

    /**
     * Loads the lines of many orders in one query.
     *
     * @param orderIds orders to load
     * @return lines ordered by order id then line position
     */
    @Query("""
            select o.id as orderId, i.ticketTypeId as ticketTypeId, i.qty as qty, i.unitPrice as unitPrice
            from PurchaseOrder o join o.items i
            where o.id in :orderIds
            order by o.id, index(i)
            """)
    List<OrderItemRow> findItems(@Param("orderIds") Collection<String> orderIds);
}
