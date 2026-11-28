package vn.nhom10.smartevent.event;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;

/** Planning task of an event. */
@Entity
@Table(name = "plan_task")
public class PlanTask implements PlanTaskFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "assignee_staff_id")
    private String assigneeStaffId;

    @Column(name = "status", nullable = false)
    private TaskStatus status;

    @Column(name = "start_at", nullable = false)
    private Instant startAt;

    @Column(name = "due_at", nullable = false)
    private Instant dueAt;

    @Column(name = "priority", nullable = false)
    private Priority priority;

    /** Required by JPA. */
    protected PlanTask() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public PlanTask(
            String id,
            String eventId,
            String title,
            String assigneeStaffId,
            TaskStatus status,
            Instant startAt,
            Instant dueAt,
            Priority priority) {
        this.id = id;
        this.eventId = eventId;
        this.title = title;
        this.assigneeStaffId = assigneeStaffId;
        this.status = status;
        this.startAt = startAt;
        this.dueAt = dueAt;
        this.priority = priority;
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

    /** Returns {@code assigneeStaffId}. */
    public String getAssigneeStaffId() {
        return assigneeStaffId;
    }

    /** Returns {@code status}. */
    public TaskStatus getStatus() {
        return status;
    }

    /** Sets {@code status}. */
    public void setStatus(TaskStatus status) {
        this.status = status;
    }

    /** Returns {@code startAt}. */
    public Instant getStartAt() {
        return startAt;
    }

    /** Returns {@code dueAt}. */
    public Instant getDueAt() {
        return dueAt;
    }

    /** Returns {@code priority}. */
    public Priority getPriority() {
        return priority;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof PlanTask other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
