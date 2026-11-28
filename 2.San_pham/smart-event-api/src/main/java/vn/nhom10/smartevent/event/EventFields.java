package vn.nhom10.smartevent.event;

import java.time.Instant;

/**
 * Read-only columns of an event.
 *
 * <p>Implemented by the entity and extended by the repository projection row, so one mapper method serves both.
 * The projection is a separate sub-interface on purpose: Spring Data disables projection when the entity itself
 * implements the declared return type ({@code ReturnedType.isProjecting()}).
 */
public interface EventFields {

    /** Returns the id. */
    String getId();

    /** Returns the name. */
    String getName();

    /** Returns the slug. */
    String getSlug();

    /** Returns the venue. */
    String getVenue();

    /** Returns the start. */
    Instant getStartAt();

    /** Returns the end. */
    Instant getEndAt();

    /** Returns the status. */
    EventStatus getStatus();

    /** Returns the capacity. */
    int getCapacity();

    /** Returns the cover URL or null. */
    String getCoverUrl();
}
