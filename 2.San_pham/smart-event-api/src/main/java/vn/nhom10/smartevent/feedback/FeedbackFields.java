package vn.nhom10.smartevent.feedback;

import java.time.Instant;

/** Scalar columns of a feedback, shared by the entity and list projections (session ratings come separately). */
public interface FeedbackFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the attendee id. */
    String getAttendeeId();

    /** Returns the NPS (0..10). */
    int getNps();

    /** Returns the overall rating (1..5). */
    int getRating();

    /** Returns the comment. */
    String getComment();

    /** Returns the creation time. */
    Instant getCreatedAt();
}
