package vn.nhom10.smartevent.checkin;

import java.time.Instant;

/** Columns of a check-in, shared by the entity and list projections. */
public interface CheckInFields {

    /** Returns the id. */
    String getId();

    /** Returns the checked-in ticket id. */
    String getTicketId();

    /** Returns the event id. */
    String getEventId();

    /** Returns how the ticket was scanned. */
    CheckInMethod getMethod();

    /** Returns the gate name. */
    String getGate();

    /** Returns the staff member who scanned, or null when the scan was not made by a staff member. */
    String getStaffId();

    /** Returns the app user who recorded the scan. */
    String getCheckedInBy();

    /** Returns the check-in time. */
    Instant getAt();
}
