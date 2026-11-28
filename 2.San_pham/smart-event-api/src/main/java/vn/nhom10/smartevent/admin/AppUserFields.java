package vn.nhom10.smartevent.admin;

import vn.nhom10.smartevent.common.security.Role;

/** Columns of an application user, shared by the entity and list projections. */
public interface AppUserFields {

    /** Returns the id. */
    String getId();

    /** Returns the display name. */
    String getName();

    /** Returns the e-mail. */
    String getEmail();

    /** Returns the role. */
    Role getRole();

    /** Returns the avatar URL, or null. */
    String getAvatarUrl();

    /** Returns the linked vendor id, or null. */
    String getVendorId();

    /** Returns the linked sponsor id, or null. */
    String getSponsorId();

    /** Returns the linked staff id, or null. */
    String getStaffId();

    /** Returns the linked attendee id, or null. */
    String getAttendeeId();
}
