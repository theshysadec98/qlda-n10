package vn.nhom10.smartevent.staff;

import java.time.Instant;

/** Columns of a shift, shared by the entity and list projections. */
public interface ShiftFields {

    /** Returns the id. */
    String getId();

    /** Returns the staff id. */
    String getStaffId();

    /** Returns the zone id. */
    String getZoneId();

    /** Returns the start. */
    Instant getStartAt();

    /** Returns the end. */
    Instant getEndAt();

    /** Returns the attendance time, or null. */
    Instant getAttendedAt();
}
