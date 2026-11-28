package vn.nhom10.smartevent.event;

import java.time.Instant;

/**
 * Read-only columns of a milestone.
 *
 * <p>Implemented by the entity and extended by the repository projection row, so one mapper method serves both.
 * The projection is a separate sub-interface on purpose: Spring Data disables projection when the entity itself
 * implements the declared return type ({@code ReturnedType.isProjecting()}).
 */
public interface MilestoneFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the title. */
    String getTitle();

    /** Returns the due date. */
    Instant getDueAt();

    /** Returns whether it is done. */
    boolean isDone();
}
