package vn.nhom10.smartevent.program;

import java.time.Instant;

/**
 * Read-only scalar columns of a session (speaker ids live in a child table and are loaded separately).
 *
 * <p>Implemented by the entity and extended by the repository projection row, so one mapper method serves both.
 * The projection is a separate sub-interface on purpose: Spring Data disables projection when the entity itself
 * implements the declared return type ({@code ReturnedType.isProjecting()}).
 */
public interface SessionFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the room id. */
    String getRoomId();

    /** Returns the title. */
    String getTitle();

    /** Returns the track. */
    String getTrack();

    /** Returns the start. */
    Instant getStartAt();

    /** Returns the end. */
    Instant getEndAt();
}
