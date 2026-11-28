package vn.nhom10.smartevent.sponsor;

import java.time.Instant;

/** Columns of a booth visit, shared by the entity and list projections. */
public interface BoothVisitFields {

    /** Returns {@code id}. */
    String getId();

    /** Returns {@code sponsorId}. */
    String getSponsorId();

    /** Returns {@code attendeeId}. */
    String getAttendeeId();

    /** Returns {@code at}. */
    Instant getAt();
}
