package vn.nhom10.smartevent.attendee;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.nhom10.smartevent.common.persistence.OwnedValueRow;

/** Persistence for {@link Attendee}. */
public interface AttendeeRepository extends JpaRepository<Attendee, String> {

    /** Columns of an attendee list row (interests/schedule come from the batch finders). */
    interface AttendeeRow extends AttendeeFields {}

    /**
     * Lists attendees with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId event filter
     * @param segment segment filter
     * @return rows ordered by creation time, then id
     */
    @Query("""
            select a.id as id, a.eventId as eventId, a.fullName as fullName, a.email as email, a.phone as phone,
                   a.company as company, a.segment as segment, a.createdAt as createdAt
            from Attendee a
            where (:eventId is null or a.eventId = :eventId)
              and (:segment is null or a.segment = :segment)
            order by a.createdAt, a.id
            """)
    List<AttendeeRow> findRows(@Param("eventId") String eventId, @Param("segment") Segment segment);

    /**
     * Loads interests of many attendees in one query.
     *
     * @param attendeeIds attendees to load
     * @return (attendeeId, interest) pairs in stored order
     */
    @Query("""
            select a.id as ownerId, i as value
            from Attendee a join a.interests i
            where a.id in :attendeeIds
            order by a.id, index(i)
            """)
    List<OwnedValueRow> findInterests(@Param("attendeeIds") Collection<String> attendeeIds);

    /**
     * Loads scheduled session ids of many attendees in one query.
     *
     * @param attendeeIds attendees to load
     * @return (attendeeId, sessionId) pairs in stored order
     */
    @Query("""
            select a.id as ownerId, s as value
            from Attendee a join a.scheduleSessionIds s
            where a.id in :attendeeIds
            order by a.id, index(s)
            """)
    List<OwnedValueRow> findScheduleSessionIds(@Param("attendeeIds") Collection<String> attendeeIds);

    /**
     * Whether the attendee exists and belongs to the event (one query for both purchase checks).
     *
     * @param id attendee id
     * @param eventId event id
     * @return true when the attendee is registered for the event
     */
    boolean existsByIdAndEventId(String id, String eventId);

    /**
     * Registration times of an event's attendees (attendance forecast).
     *
     * @param eventId event id
     * @return {@code createdAt} of every attendee of the event, unordered
     */
    @Query("select a.createdAt from Attendee a where a.eventId = :eventId")
    List<Instant> findCreatedAtByEventId(@Param("eventId") String eventId);

    /**
     * Counts the attendees of an event.
     *
     * @param eventId event id
     * @return number of attendees
     */
    long countByEventId(String eventId);
}
