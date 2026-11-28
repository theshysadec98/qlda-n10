package vn.nhom10.smartevent.staff;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Shift}. */
public interface ShiftRepository extends JpaRepository<Shift, String> {

    /** Columns of a Shift list row. */
    interface ShiftRow extends ShiftFields {}

    /**
     * Lists rows with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId eventId filter
     * @param staffId staffId filter
     * @param zoneId zoneId filter
     * @return rows ordered by sh.startAt, sh.id
     */
    @Query("""
            select sh.id as id, sh.staffId as staffId, sh.zoneId as zoneId, sh.startAt as startAt, sh.endAt as endAt, sh.attendedAt as attendedAt
            from Shift sh join Staff st on st.id = sh.staffId
            where (:eventId is null or st.eventId = :eventId)
            and (:staffId is null or sh.staffId = :staffId)
            and (:zoneId is null or sh.zoneId = :zoneId)
            order by sh.startAt, sh.id
            """)
    List<ShiftRow> findRows(
            @Param("eventId") String eventId, @Param("staffId") String staffId, @Param("zoneId") String zoneId);
}
