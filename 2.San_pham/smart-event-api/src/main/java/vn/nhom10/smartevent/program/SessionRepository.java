package vn.nhom10.smartevent.program;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.nhom10.smartevent.common.persistence.OwnedValueRow;

/** Persistence for {@link Session}. */
public interface SessionRepository extends JpaRepository<Session, String> {

    /** Columns of a session list row (speakers come from {@link #findSpeakerIds}). */
    interface SessionRow extends SessionFields {}

    /**
     * Lists sessions with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId event filter
     * @param roomId room filter
     * @return rows ordered by start time, then id
     */
    @Query("""
            select s.id as id, s.eventId as eventId, s.roomId as roomId, s.title as title, s.track as track,
                   s.startAt as startAt, s.endAt as endAt
            from Session s
            where (:eventId is null or s.eventId = :eventId)
              and (:roomId is null or s.roomId = :roomId)
            order by s.startAt, s.id
            """)
    List<SessionRow> findRows(@Param("eventId") String eventId, @Param("roomId") String roomId);

    /**
     * Loads speaker ids of many sessions in one query (no query-in-loop).
     *
     * @param sessionIds sessions to load
     * @return (sessionId, speakerId) pairs in speaker order
     */
    @Query("""
            select s.id as ownerId, sp as value
            from Session s join s.speakerIds sp
            where s.id in :sessionIds
            order by s.id, index(sp)
            """)
    List<OwnedValueRow> findSpeakerIds(@Param("sessionIds") Collection<String> sessionIds);

    /**
     * Counts how many of the given sessions belong to an event (one query for the whole set).
     *
     * @param ids session ids (distinct)
     * @param eventId event id
     * @return number of those sessions that are in the event
     */
    long countByIdInAndEventId(Collection<String> ids, String eventId);

    /**
     * Tells whether a session exists and belongs to the event.
     *
     * @param id session id
     * @param eventId event id
     * @return {@code true} when the session is in that event
     */
    boolean existsByIdAndEventId(String id, String eventId);

    /**
     * Loads sessions by id, whatever their event.
     *
     * @param ids session ids (non-empty)
     * @return rows ordered by start, then id; unknown ids are absent
     */
    @Query("""
            select s.id as id, s.eventId as eventId, s.roomId as roomId, s.title as title, s.track as track,
                   s.startAt as startAt, s.endAt as endAt
            from Session s
            where s.id in :ids
            order by s.startAt, s.id
            """)
    List<SessionRow> findRowsByIds(@Param("ids") Collection<String> ids);

    /**
     * Returns the first session of an event starting strictly after an instant (ties by id).
     *
     * @param eventId event id
     * @param after exclusive lower bound of the start
     * @return the next session, empty when none is left
     */
    Optional<SessionRow> findFirstByEventIdAndStartAtAfterOrderByStartAtAscIdAsc(String eventId, Instant after);
}
