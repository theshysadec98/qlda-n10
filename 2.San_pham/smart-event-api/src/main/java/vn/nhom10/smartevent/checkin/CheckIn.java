package vn.nhom10.smartevent.checkin;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;
import vn.nhom10.smartevent.common.persistence.AssignedIdEntity;

/** Gate check-in of a ticket (at most one per ticket). */
@Entity
@Table(name = "check_in")
public class CheckIn extends AssignedIdEntity implements CheckInFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "ticket_id", nullable = false)
    private String ticketId;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "method", nullable = false)
    private CheckInMethod method;

    @Column(name = "gate", nullable = false)
    private String gate;

    @Column(name = "staff_id")
    private String staffId;

    @Column(name = "checked_in_by", nullable = false)
    private String checkedInBy;

    @Column(name = "at", nullable = false)
    private Instant at;

    /** Required by JPA. */
    protected CheckIn() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     * @param staffId scanning staff member, or null when the scan was not made by a staff member
     * @param checkedInBy app user who recorded the scan (from the JWT)
     */
    public CheckIn(
            String id,
            String ticketId,
            String eventId,
            CheckInMethod method,
            String gate,
            String staffId,
            String checkedInBy,
            Instant at) {
        this.id = id;
        this.ticketId = ticketId;
        this.eventId = eventId;
        this.method = method;
        this.gate = gate;
        this.staffId = staffId;
        this.checkedInBy = checkedInBy;
        this.at = at;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code ticketId}. */
    public String getTicketId() {
        return ticketId;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code method}. */
    public CheckInMethod getMethod() {
        return method;
    }

    /** Returns {@code gate}. */
    public String getGate() {
        return gate;
    }

    /** Returns {@code staffId}. */
    public String getStaffId() {
        return staffId;
    }

    /** Returns {@code checkedInBy}. */
    public String getCheckedInBy() {
        return checkedInBy;
    }

    /** Returns {@code at}. */
    public Instant getAt() {
        return at;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof CheckIn other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
