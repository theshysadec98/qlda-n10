package vn.nhom10.smartevent.budget;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;
import vn.nhom10.smartevent.common.persistence.AssignedIdEntity;

/** Planned vs actual budget line; amounts in VND. */
@Entity
@Table(name = "budget_item")
public class BudgetItem extends AssignedIdEntity implements BudgetItemFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "category", nullable = false)
    private BudgetCategory category;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "planned", nullable = false)
    private long planned;

    @Column(name = "actual", nullable = false)
    private long actual;

    /** Required by JPA. */
    protected BudgetItem() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public BudgetItem(String id, String eventId, BudgetCategory category, String name, long planned, long actual) {
        this.id = id;
        this.eventId = eventId;
        this.category = category;
        this.name = name;
        this.planned = planned;
        this.actual = actual;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Sets {@code eventId}. */
    public void setEventId(String eventId) {
        this.eventId = eventId;
    }

    /** Returns {@code category}. */
    public BudgetCategory getCategory() {
        return category;
    }

    /** Sets {@code category}. */
    public void setCategory(BudgetCategory category) {
        this.category = category;
    }

    /** Returns {@code name}. */
    public String getName() {
        return name;
    }

    /** Sets {@code name}. */
    public void setName(String name) {
        this.name = name;
    }

    /** Returns {@code planned}. */
    public long getPlanned() {
        return planned;
    }

    /** Sets {@code planned}. */
    public void setPlanned(long planned) {
        this.planned = planned;
    }

    /** Returns {@code actual}. */
    public long getActual() {
        return actual;
    }

    /** Sets {@code actual}. */
    public void setActual(long actual) {
        this.actual = actual;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof BudgetItem other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
