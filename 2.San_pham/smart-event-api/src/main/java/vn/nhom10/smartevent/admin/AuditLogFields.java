package vn.nhom10.smartevent.admin;

import java.time.Instant;

/** Columns of an audit-log entry, shared by the entity and list projections. */
public interface AuditLogFields {

    /** Returns the id. */
    String getId();

    /** Returns the acting user id. */
    String getUserId();

    /** Returns the action label. */
    String getAction();

    /** Returns what the action touched. */
    String getTarget();

    /** Returns the time. */
    Instant getAt();
}
