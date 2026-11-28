package vn.nhom10.smartevent.iot;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Reading}. */
public interface ReadingRepository extends JpaRepository<Reading, ReadingId> {

    /** Columns of a reading row. */
    interface ReadingRow {
        String getDeviceId();

        String getZoneId();

        Instant getAt();

        Integer getPeople();

        Double getTemperature();
    }

    /**
     * Lists readings of an event with an optional zone filter (a {@code null} filter is ignored).
     *
     * @param eventId event whose zones are included
     * @param zoneId zone filter
     * @return rows ordered by time (oldest first), then device id
     */
    @Query("""
            select r.deviceId as deviceId, r.zoneId as zoneId, r.at as at, r.people as people,
                   r.temperature as temperature
            from Reading r join Zone z on z.id = r.zoneId
            where z.eventId = :eventId
              and (:zoneId is null or r.zoneId = :zoneId)
            order by r.at, r.deviceId
            """)
    List<ReadingRow> findRows(@Param("eventId") String eventId, @Param("zoneId") String zoneId);

    /**
     * Returns the most recent reading with a non-null people count of every zone of an event, whichever device
     * produced it. A zone without such a reading is absent.
     *
     * @param eventId event id
     * @return one row per zone, ordered by zone id
     */
    @Query(value = """
            select distinct on (r.zone_id) r.device_id as deviceId, r.zone_id as zoneId, r.at as at,
                   r.people as people, r.temperature as temperature
            from reading r join zone z on z.id = r.zone_id
            where z.event_id = :eventId and r.people is not null
            order by r.zone_id, r.at desc, r.device_id
            """, nativeQuery = true)
    List<ReadingRow> findLatestPeoplePerZone(@Param("eventId") String eventId);

    /**
     * Returns the most recent reading with a non-null temperature of every zone of an event, whichever device
     * produced it. A zone without such a reading is absent.
     *
     * @param eventId event id
     * @return one row per zone, ordered by zone id
     */
    @Query(value = """
            select distinct on (r.zone_id) r.device_id as deviceId, r.zone_id as zoneId, r.at as at,
                   r.people as people, r.temperature as temperature
            from reading r join zone z on z.id = r.zone_id
            where z.event_id = :eventId and r.temperature is not null
            order by r.zone_id, r.at desc, r.device_id
            """, nativeQuery = true)
    List<ReadingRow> findLatestTemperaturePerZone(@Param("eventId") String eventId);
}
