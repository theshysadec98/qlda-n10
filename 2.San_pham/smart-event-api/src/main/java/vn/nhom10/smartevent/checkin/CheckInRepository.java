package vn.nhom10.smartevent.checkin;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link CheckIn}. */
public interface CheckInRepository extends JpaRepository<CheckIn, String> {

    /** Columns of a check-in list row. */
    interface CheckInRow extends CheckInFields {}

    /**
     * Lists check-ins with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId event filter
     * @param staffId staff filter, matched against the displayed value {@code coalesce(staffId, checkedInBy)}
     * @return rows ordered by time (newest first), then id
     */
    @Query("""
            select c.id as id, c.ticketId as ticketId, c.eventId as eventId, c.method as method, c.gate as gate,
                   c.staffId as staffId, c.checkedInBy as checkedInBy, c.at as at
            from CheckIn c
            where (:eventId is null or c.eventId = :eventId)
              and (:staffId is null or coalesce(c.staffId, c.checkedInBy) = :staffId)
            order by c.at desc, c.id
            """)
    List<CheckInRow> findRows(@Param("eventId") String eventId, @Param("staffId") String staffId);

    /**
     * Checks whether a ticket was already checked in.
     *
     * @param ticketId ticket id
     * @return true if a check-in exists
     */
    boolean existsByTicketId(String ticketId);

    /**
     * Counts the check-ins of an event.
     *
     * @param eventId event id
     * @return number of check-ins
     */
    long countByEventId(String eventId);
}
