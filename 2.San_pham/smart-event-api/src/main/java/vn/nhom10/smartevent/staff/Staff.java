package vn.nhom10.smartevent.staff;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/** Event staff member or volunteer. */
@Entity
@Table(name = "staff")
public class Staff implements StaffFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(name = "phone", nullable = false)
    private String phone;

    @Column(name = "position", nullable = false)
    private StaffPosition position;

    @Column(name = "is_volunteer", nullable = false)
    private boolean volunteer;

    /** Required by JPA. */
    protected Staff() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Staff(String id, String eventId, String fullName, String phone, StaffPosition position, boolean volunteer) {
        this.id = id;
        this.eventId = eventId;
        this.fullName = fullName;
        this.phone = phone;
        this.position = position;
        this.volunteer = volunteer;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code fullName}. */
    public String getFullName() {
        return fullName;
    }

    /** Returns {@code phone}. */
    public String getPhone() {
        return phone;
    }

    /** Returns {@code position}. */
    public StaffPosition getPosition() {
        return position;
    }

    /** Returns {@code volunteer}. */
    public boolean isVolunteer() {
        return volunteer;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Staff other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
