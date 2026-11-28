package vn.nhom10.smartevent.iot;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Device}. */
public interface DeviceRepository extends JpaRepository<Device, String> {

    /** Columns of a Device list row. */
    interface DeviceRow extends DeviceFields {}

    /**
     * Lists rows with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId eventId filter
     * @param zoneId zoneId filter
     * @return rows ordered by d.id
     */
    @Query("""
            select d.id as id, d.eventId as eventId, d.zoneId as zoneId, d.kind as kind, d.status as status, d.lastSeen as lastSeen
            from Device d
            where (:eventId is null or d.eventId = :eventId)
            and (:zoneId is null or d.zoneId = :zoneId)
            order by d.id
            """)
    List<DeviceRow> findRows(@Param("eventId") String eventId, @Param("zoneId") String zoneId);

    /**
     * Loads many devices in one query (reading ingest).
     *
     * @param ids device ids
     * @return rows of the devices that exist, ordered by id
     */
    @Query("""
            select d.id as id, d.eventId as eventId, d.zoneId as zoneId, d.kind as kind, d.status as status, d.lastSeen as lastSeen
            from Device d
            where d.id in :ids
            order by d.id
            """)
    List<DeviceRow> findRowsByIds(@Param("ids") Collection<String> ids);
}
