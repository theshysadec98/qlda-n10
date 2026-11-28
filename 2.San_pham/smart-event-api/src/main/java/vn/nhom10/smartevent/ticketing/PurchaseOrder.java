package vn.nhom10.smartevent.ticketing;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import vn.nhom10.smartevent.common.persistence.AssignedIdEntity;

/** Ticket order of an attendee. */
@Entity
@Table(name = "purchase_order")
public class PurchaseOrder extends AssignedIdEntity implements OrderFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "attendee_id", nullable = false)
    private String attendeeId;

    @Column(name = "discount_code")
    private String discountCode;

    @Column(name = "total", nullable = false)
    private long total;

    @Column(name = "status", nullable = false)
    private OrderStatus status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @ElementCollection
    @CollectionTable(name = "order_item", joinColumns = @JoinColumn(name = "order_id"))
    @OrderColumn(name = "position")
    private List<OrderItem> items = new ArrayList<>();

    /** Required by JPA. */
    protected PurchaseOrder() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public PurchaseOrder(
            String id,
            String eventId,
            String attendeeId,
            String discountCode,
            long total,
            OrderStatus status,
            Instant createdAt,
            List<OrderItem> items) {
        this.id = id;
        this.eventId = eventId;
        this.attendeeId = attendeeId;
        this.discountCode = discountCode;
        this.total = total;
        this.status = status;
        this.createdAt = createdAt;
        this.items.addAll(items);
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code attendeeId}. */
    public String getAttendeeId() {
        return attendeeId;
    }

    /** Returns {@code discountCode}. */
    public String getDiscountCode() {
        return discountCode;
    }

    /** Returns {@code total}. */
    public long getTotal() {
        return total;
    }

    /** Returns {@code status}. */
    public OrderStatus getStatus() {
        return status;
    }

    /** Returns {@code createdAt}. */
    public Instant getCreatedAt() {
        return createdAt;
    }

    /** Returns {@code items} as an unmodifiable view. */
    public List<OrderItem> getItems() {
        return Collections.unmodifiableList(items);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof PurchaseOrder other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
