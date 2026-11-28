package vn.nhom10.smartevent.sponsor;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link BoothVisit}. */
public interface BoothVisitRepository extends JpaRepository<BoothVisit, String> {

    /** Columns of a booth visit list row. */
    interface BoothVisitRow extends BoothVisitFields {}

    /**
     * Lists booth visits with optional filters (a {@code null} filter is ignored). A visit belongs to the event of
     * its attendee ({@code booth_visit} has no event column).
     *
     * @param sponsorId sponsor filter (the caller's own id for sponsor users)
     * @param attendeeId attendee filter
     * @param eventId event filter (event of the visiting attendee)
     * @return rows ordered by time, then id
     */
    @Query("""
            select bv.id as id, bv.sponsorId as sponsorId, bv.attendeeId as attendeeId, bv.at as at
            from BoothVisit bv join Attendee a on a.id = bv.attendeeId
            where (:sponsorId is null or bv.sponsorId = :sponsorId)
              and (:attendeeId is null or bv.attendeeId = :attendeeId)
              and (:eventId is null or a.eventId = :eventId)
            order by bv.at, bv.id
            """)
    List<BoothVisitRow> findRows(
            @Param("sponsorId") String sponsorId,
            @Param("attendeeId") String attendeeId,
            @Param("eventId") String eventId);

    /**
     * Counts the visits of a sponsor booth.
     *
     * @param sponsorId sponsor id
     * @return number of visits
     */
    long countBySponsorId(String sponsorId);
}
