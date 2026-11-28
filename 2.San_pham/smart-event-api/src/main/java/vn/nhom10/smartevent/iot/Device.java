package vn.nhom10.smartevent.iot;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;

/** IoT device installed in a zone. */
@Entity
@Table(name = "device")
public class Device implements DeviceFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "zone_id", nullable = false)
    private String zoneId;

    @Column(name = "kind", nullable = false)
    private DeviceKind kind;

    @Column(name = "status", nullable = false)
    private DeviceStatus status;

    @Column(name = "last_seen", nullable = false)
    private Instant lastSeen;

    /** Required by JPA. */
    protected Device() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Device(String id, String eventId, String zoneId, DeviceKind kind, DeviceStatus status, Instant lastSeen) {
        this.id = id;
        this.eventId = eventId;
        this.zoneId = zoneId;
        this.kind = kind;
        this.status = status;
        this.lastSeen = lastSeen;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code zoneId}. */
    public String getZoneId() {
        return zoneId;
    }

    /** Returns {@code kind}. */
    public DeviceKind getKind() {
        return kind;
    }

    /** Returns {@code status}. */
    public DeviceStatus getStatus() {
        return status;
    }

    /** Sets {@code status}. */
    public void setStatus(DeviceStatus status) {
        this.status = status;
    }

    /** Returns {@code lastSeen}. */
    public Instant getLastSeen() {
        return lastSeen;
    }

    /** Sets {@code lastSeen}. */
    public void setLastSeen(Instant lastSeen) {
        this.lastSeen = lastSeen;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Device other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
