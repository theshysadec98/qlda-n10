package vn.nhom10.smartevent.sponsor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;

/** Visit of an attendee at a sponsor booth. */
@Entity
@Table(name = "booth_visit")
public class BoothVisit implements BoothVisitFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "sponsor_id", nullable = false)
    private String sponsorId;

    @Column(name = "attendee_id", nullable = false)
    private String attendeeId;

    @Column(name = "at", nullable = false)
    private Instant at;

    /** Required by JPA. */
    protected BoothVisit() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public BoothVisit(String id, String sponsorId, String attendeeId, Instant at) {
        this.id = id;
        this.sponsorId = sponsorId;
        this.attendeeId = attendeeId;
        this.at = at;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code sponsorId}. */
    public String getSponsorId() {
        return sponsorId;
    }

    /** Returns {@code attendeeId}. */
    public String getAttendeeId() {
        return attendeeId;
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
        if (!(o instanceof BoothVisit other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
