package vn.nhom10.smartevent.attendee;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import vn.nhom10.smartevent.common.persistence.AssignedIdEntity;

/** Event attendee with interests and a personal schedule. */
@Entity
@Table(name = "attendee")
public class Attendee extends AssignedIdEntity implements AttendeeFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(name = "email", nullable = false)
    private String email;

    @Column(name = "phone", nullable = false)
    private String phone;

    @Column(name = "company")
    private String company;

    @Column(name = "segment", nullable = false)
    private Segment segment;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @ElementCollection
    @CollectionTable(name = "attendee_interest", joinColumns = @JoinColumn(name = "attendee_id"))
    @OrderColumn(name = "position")
    @Column(name = "interest", nullable = false)
    private List<String> interests = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "attendee_schedule", joinColumns = @JoinColumn(name = "attendee_id"))
    @OrderColumn(name = "position")
    @Column(name = "session_id", nullable = false)
    private List<String> scheduleSessionIds = new ArrayList<>();

    /** Required by JPA. */
    protected Attendee() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Attendee(
            String id,
            String eventId,
            String fullName,
            String email,
            String phone,
            String company,
            Segment segment,
            Instant createdAt,
            List<String> interests,
            List<String> scheduleSessionIds) {
        this.id = id;
        this.eventId = eventId;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.company = company;
        this.segment = segment;
        this.createdAt = createdAt;
        this.interests.addAll(interests);
        this.scheduleSessionIds.addAll(scheduleSessionIds);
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

    /** Returns {@code email}. */
    public String getEmail() {
        return email;
    }

    /** Returns {@code phone}. */
    public String getPhone() {
        return phone;
    }

    /** Returns {@code company}. */
    public String getCompany() {
        return company;
    }

    /** Returns {@code segment}. */
    public Segment getSegment() {
        return segment;
    }

    /** Returns {@code createdAt}. */
    public Instant getCreatedAt() {
        return createdAt;
    }

    /** Returns {@code interests} as an unmodifiable view. */
    public List<String> getInterests() {
        return Collections.unmodifiableList(interests);
    }

    /** Returns {@code scheduleSessionIds} as an unmodifiable view. */
    public List<String> getScheduleSessionIds() {
        return Collections.unmodifiableList(scheduleSessionIds);
    }

    /**
     * Adds the session to the personal schedule if absent, removes it if present.
     *
     * @param sessionId session to toggle
     * @return true if the session is scheduled after the call
     */
    public boolean toggleSession(String sessionId) {
        if (scheduleSessionIds.remove(sessionId)) {
            return false;
        }
        scheduleSessionIds.add(sessionId);
        return true;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Attendee other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
