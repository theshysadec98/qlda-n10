package vn.nhom10.smartevent.feedback;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** Rating of one session inside a feedback (stored in {@code feedback_session_rating}). */
@Embeddable
public class SessionRating {

    @Column(name = "session_id", nullable = false)
    private String sessionId;

    @Column(name = "rating", nullable = false)
    private int rating;

    /** Required by JPA. */
    protected SessionRating() {}

    /**
     * Creates a session rating.
     *
     * @param sessionId rated session
     * @param rating 1..5
     */
    public SessionRating(String sessionId, int rating) {
        this.sessionId = sessionId;
        this.rating = rating;
    }

    /** Returns the session id. */
    public String getSessionId() {
        return sessionId;
    }

    /** Returns the rating. */
    public int getRating() {
        return rating;
    }
}
