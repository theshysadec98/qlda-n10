package vn.nhom10.smartevent.event;

import java.time.Instant;

/**
 * Read-only columns of a plan task.
 *
 * <p>Implemented by the entity and extended by the repository projection row, so one mapper method serves both.
 * The projection is a separate sub-interface on purpose: Spring Data disables projection when the entity itself
 * implements the declared return type ({@code ReturnedType.isProjecting()}).
 */
public interface PlanTaskFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the title. */
    String getTitle();

    /** Returns the assignee staff id or null. */
    String getAssigneeStaffId();

    /** Returns the status. */
    TaskStatus getStatus();

    /** Returns the start. */
    Instant getStartAt();

    /** Returns the due date. */
    Instant getDueAt();

    /** Returns the priority. */
    Priority getPriority();
}
