package vn.nhom10.smartevent.feedback;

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

/** Post-event feedback of an attendee with optional per-session ratings. */
@Entity
@Table(name = "feedback")
public class Feedback extends AssignedIdEntity implements FeedbackFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "attendee_id", nullable = false)
    private String attendeeId;

    @Column(name = "nps", nullable = false)
    private int nps;

    @Column(name = "rating", nullable = false)
    private int rating;

    @Column(name = "comment", nullable = false)
    private String comment;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @ElementCollection
    @CollectionTable(name = "feedback_session_rating", joinColumns = @JoinColumn(name = "feedback_id"))
    @OrderColumn(name = "position")
    private List<SessionRating> sessionRatings = new ArrayList<>();

    /** Required by JPA. */
    protected Feedback() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     * @param nps 0..10
     * @param rating 1..5
     */
    public Feedback(
            String id,
            String eventId,
            String attendeeId,
            int nps,
            int rating,
            String comment,
            Instant createdAt,
            List<SessionRating> sessionRatings) {
        this.id = id;
        this.eventId = eventId;
        this.attendeeId = attendeeId;
        this.nps = nps;
        this.rating = rating;
        this.comment = comment;
        this.createdAt = createdAt;
        this.sessionRatings.addAll(sessionRatings);
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code attendeeId}. */
    public String getAttendeeId() {
        return attendeeId;
    }

    /** Returns {@code nps}. */
    public int getNps() {
        return nps;
    }

    /** Returns {@code rating}. */
    public int getRating() {
        return rating;
    }

    /** Returns {@code comment}. */
    public String getComment() {
        return comment;
    }

    /** Returns {@code createdAt}. */
    public Instant getCreatedAt() {
        return createdAt;
    }

    /** Returns {@code sessionRatings} as an unmodifiable view. */
    public List<SessionRating> getSessionRatings() {
        return Collections.unmodifiableList(sessionRatings);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Feedback other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
