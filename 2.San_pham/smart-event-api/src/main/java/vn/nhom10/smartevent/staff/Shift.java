package vn.nhom10.smartevent.staff;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;
import vn.nhom10.smartevent.common.persistence.AssignedIdEntity;

/** Work shift of a staff member in a zone. */
@Entity
@Table(name = "shift")
public class Shift extends AssignedIdEntity implements ShiftFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "staff_id", nullable = false)
    private String staffId;

    @Column(name = "zone_id", nullable = false)
    private String zoneId;

    @Column(name = "start_at", nullable = false)
    private Instant startAt;

    @Column(name = "end_at", nullable = false)
    private Instant endAt;

    @Column(name = "attended_at")
    private Instant attendedAt;

    /** Required by JPA. */
    protected Shift() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Shift(String id, String staffId, String zoneId, Instant startAt, Instant endAt, Instant attendedAt) {
        this.id = id;
        this.staffId = staffId;
        this.zoneId = zoneId;
        this.startAt = startAt;
        this.endAt = endAt;
        this.attendedAt = attendedAt;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code staffId}. */
    public String getStaffId() {
        return staffId;
    }

    /** Returns {@code zoneId}. */
    public String getZoneId() {
        return zoneId;
    }

    /** Returns {@code startAt}. */
    public Instant getStartAt() {
        return startAt;
    }

    /** Returns {@code endAt}. */
    public Instant getEndAt() {
        return endAt;
    }

    /** Returns {@code attendedAt}. */
    public Instant getAttendedAt() {
        return attendedAt;
    }

    /** Sets {@code attendedAt}. */
    public void setAttendedAt(Instant attendedAt) {
        this.attendedAt = attendedAt;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Shift other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
