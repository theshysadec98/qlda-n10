package vn.nhom10.smartevent.budget;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/** Income entry of an event; amount in VND. */
@Entity
@Table(name = "income")
public class Income implements IncomeFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "source", nullable = false)
    private IncomeSource source;

    @Column(name = "amount", nullable = false)
    private long amount;

    @Column(name = "note", nullable = false)
    private String note;

    /** Required by JPA. */
    protected Income() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Income(String id, String eventId, IncomeSource source, long amount, String note) {
        this.id = id;
        this.eventId = eventId;
        this.source = source;
        this.amount = amount;
        this.note = note;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code source}. */
    public IncomeSource getSource() {
        return source;
    }

    /** Returns {@code amount}. */
    public long getAmount() {
        return amount;
    }

    /** Returns {@code note}. */
    public String getNote() {
        return note;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Income other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
