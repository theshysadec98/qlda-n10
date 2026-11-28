package vn.nhom10.smartevent.ticketing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;

/** Sellable ticket category with a quota. */
@Entity
@Table(name = "ticket_type")
public class TicketType implements TicketTypeFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "price", nullable = false)
    private long price;

    @Column(name = "quota", nullable = false)
    private int quota;

    @Column(name = "sold", nullable = false)
    private int sold;

    @Column(name = "sales_start", nullable = false)
    private Instant salesStart;

    @Column(name = "sales_end", nullable = false)
    private Instant salesEnd;

    /** Required by JPA. */
    protected TicketType() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public TicketType(
            String id,
            String eventId,
            String name,
            long price,
            int quota,
            int sold,
            Instant salesStart,
            Instant salesEnd) {
        this.id = id;
        this.eventId = eventId;
        this.name = name;
        this.price = price;
        this.quota = quota;
        this.sold = sold;
        this.salesStart = salesStart;
        this.salesEnd = salesEnd;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code name}. */
    public String getName() {
        return name;
    }

    /** Returns {@code price}. */
    public long getPrice() {
        return price;
    }

    /** Returns {@code quota}. */
    public int getQuota() {
        return quota;
    }

    /** Returns {@code sold}. */
    public int getSold() {
        return sold;
    }

    /** Sets {@code sold}. */
    public void setSold(int sold) {
        this.sold = sold;
    }

    /** Returns {@code salesStart}. */
    public Instant getSalesStart() {
        return salesStart;
    }

    /** Returns {@code salesEnd}. */
    public Instant getSalesEnd() {
        return salesEnd;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof TicketType other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
