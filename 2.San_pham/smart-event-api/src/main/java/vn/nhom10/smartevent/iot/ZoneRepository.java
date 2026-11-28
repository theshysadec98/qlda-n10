package vn.nhom10.smartevent.iot;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Zone}. */
public interface ZoneRepository extends JpaRepository<Zone, String> {

    /** Columns of a Zone list row. */
    interface ZoneRow extends ZoneFields {}

    /**
     * Lists rows with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId eventId filter
     * @return rows ordered by z.name, z.id
     */
    @Query("""
            select z.id as id, z.eventId as eventId, z.name as name, z.capacity as capacity, z.x as x, z.y as y, z.w as w, z.h as h
            from Zone z
            where (:eventId is null or z.eventId = :eventId)
            order by z.name, z.id
            """)
    List<ZoneRow> findRows(@Param("eventId") String eventId);

    /**
     * Checks that a zone exists and belongs to an event.
     *
     * @param id zone id
     * @param eventId event id
     * @return true if the zone is in the event
     */
    boolean existsByIdAndEventId(String id, String eventId);

    /**
     * Lists the zones of an event in id order (the seed's catalogue order, as the FE iterates them).
     *
     * @param eventId event id
     * @return zone rows ordered by id
     */
    List<ZoneRow> findByEventIdOrderByIdAsc(String eventId);
}
