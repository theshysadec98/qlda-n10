package vn.nhom10.smartevent.ticketing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/** Percentage discount code with a usage limit. */
@Entity
@Table(name = "discount_code")
public class DiscountCode implements DiscountCodeFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "code", nullable = false)
    private String code;

    @Column(name = "percent", nullable = false)
    private double percent;

    @Column(name = "usage_limit", nullable = false)
    private int usageLimit;

    @Column(name = "used", nullable = false)
    private int used;

    /** Required by JPA. */
    protected DiscountCode() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public DiscountCode(String id, String eventId, String code, double percent, int usageLimit, int used) {
        this.id = id;
        this.eventId = eventId;
        this.code = code;
        this.percent = percent;
        this.usageLimit = usageLimit;
        this.used = used;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code code}. */
    public String getCode() {
        return code;
    }

    /** Returns {@code percent}. */
    public double getPercent() {
        return percent;
    }

    /** Returns {@code usageLimit}. */
    public int getUsageLimit() {
        return usageLimit;
    }

    /** Returns {@code used}. */
    public int getUsed() {
        return used;
    }

    /** Sets {@code used}. */
    public void setUsed(int used) {
        this.used = used;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof DiscountCode other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
