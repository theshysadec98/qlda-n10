package vn.nhom10.smartevent.feedback;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Feedback}. */
public interface FeedbackRepository extends JpaRepository<Feedback, String> {

    /** Columns of a feedback list row (session ratings come from {@link #findSessionRatings}). */
    interface FeedbackRow extends FeedbackFields {}

    /** One session rating together with the id of its feedback. */
    interface SessionRatingRow {
        String getFeedbackId();

        String getSessionId();

        int getRating();
    }

    /**
     * Lists feedback with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId event filter
     * @param attendeeId attendee filter
     * @return rows ordered by creation time (newest first), then id
     */
    @Query("""
            select f.id as id, f.eventId as eventId, f.attendeeId as attendeeId, f.nps as nps, f.rating as rating,
                   f.comment as comment, f.createdAt as createdAt
            from Feedback f
            where (:eventId is null or f.eventId = :eventId)
              and (:attendeeId is null or f.attendeeId = :attendeeId)
            order by f.createdAt desc, f.id
            """)
    List<FeedbackRow> findRows(@Param("eventId") String eventId, @Param("attendeeId") String attendeeId);

    /**
     * Loads the session ratings of many feedbacks in one query.
     *
     * @param feedbackIds feedbacks to load
     * @return ratings ordered by feedback id then stored position
     */
    @Query("""
            select f.id as feedbackId, r.sessionId as sessionId, r.rating as rating
            from Feedback f join f.sessionRatings r
            where f.id in :feedbackIds
            order by f.id, index(r)
            """)
    List<SessionRatingRow> findSessionRatings(@Param("feedbackIds") Collection<String> feedbackIds);
}
