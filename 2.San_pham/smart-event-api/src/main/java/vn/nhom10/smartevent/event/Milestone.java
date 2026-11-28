package vn.nhom10.smartevent.event;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;

/** Planning milestone of an event. */
@Entity
@Table(name = "milestone")
public class Milestone implements MilestoneFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "due_at", nullable = false)
    private Instant dueAt;

    @Column(name = "done", nullable = false)
    private boolean done;

    /** Required by JPA. */
    protected Milestone() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Milestone(String id, String eventId, String title, Instant dueAt, boolean done) {
        this.id = id;
        this.eventId = eventId;
        this.title = title;
        this.dueAt = dueAt;
        this.done = done;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code title}. */
    public String getTitle() {
        return title;
    }

    /** Returns {@code dueAt}. */
    public Instant getDueAt() {
        return dueAt;
    }

    /** Returns {@code done}. */
    public boolean isDone() {
        return done;
    }

    /** Sets {@code done}. */
    public void setDone(boolean done) {
        this.done = done;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Milestone other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
