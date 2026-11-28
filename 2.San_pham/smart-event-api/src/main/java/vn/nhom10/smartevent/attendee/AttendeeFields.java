package vn.nhom10.smartevent.attendee;

import java.time.Instant;

/** Scalar columns of an attendee, shared by the entity and list projections (collections are loaded separately). */
public interface AttendeeFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the full name. */
    String getFullName();

    /** Returns the e-mail. */
    String getEmail();

    /** Returns the phone (may be empty). */
    String getPhone();

    /** Returns the company, or null. */
    String getCompany();

    /** Returns the segment. */
    Segment getSegment();

    /** Returns the creation time. */
    Instant getCreatedAt();
}
