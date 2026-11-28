package vn.nhom10.smartevent.iot;

import java.time.Instant;

/** Columns of a device, shared by the entity and list projections. */
public interface DeviceFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the zone id. */
    String getZoneId();

    /** Returns the kind. */
    DeviceKind getKind();

    /** Returns the status. */
    DeviceStatus getStatus();

    /** Returns the last time the device reported. */
    Instant getLastSeen();
}
