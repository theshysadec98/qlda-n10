package vn.nhom10.smartevent.staff;

/** Columns of a staff member, shared by the entity and list projections. */
public interface StaffFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the full name. */
    String getFullName();

    /** Returns the phone number. */
    String getPhone();

    /** Returns the position. */
    StaffPosition getPosition();

    /** Returns whether the member is a volunteer. */
    boolean isVolunteer();
}
