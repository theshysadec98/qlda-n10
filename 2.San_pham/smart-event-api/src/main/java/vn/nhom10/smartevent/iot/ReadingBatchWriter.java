package vn.nhom10.smartevent.iot;

import java.sql.PreparedStatement;
import java.sql.Types;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Set-based writes of the reading ingest: one JDBC batch for the inserts and one for the device refresh, instead of
 * a {@code save} per row. Joins the caller's transaction.
 */
@Repository
public class ReadingBatchWriter {

    private static final String INSERT_IGNORING_DUPLICATES =
            "insert into reading (device_id, at, zone_id, people, temperature) values (?, ?, ?, ?, ?)"
                    + " on conflict (device_id, at) do nothing";

    private static final String REFRESH_DEVICE = "update device set last_seen = greatest(last_seen, ?), status ="
            + " case when status = '" + DeviceStatus.OFFLINE.code() + "' then '" + DeviceStatus.ONLINE.code()
            + "' else status end where id = ?";

    private static final String TRIM_TO_LATEST = "delete from reading r using (select device_id, at, row_number() over"
            + " (partition by device_id order by at desc) as rn from reading where device_id = any (?)) k"
            + " where r.device_id = k.device_id and r.at = k.at and k.rn > ?";

    private final JdbcTemplate jdbc;

    /**
     * Creates the writer.
     *
     * @param jdbc JDBC access
     */
    public ReadingBatchWriter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * One reading to store.
     *
     * @param deviceId producing device
     * @param zoneId zone of the device
     * @param at measurement time
     * @param people people count or null
     * @param temperature temperature or null
     */
    public record Row(String deviceId, String zoneId, Instant at, Integer people, Double temperature) {}

    /**
     * Inserts the rows in one batch; a row whose {@code (device_id, at)} already exists is left untouched.
     *
     * @param rows readings to store
     */
    public void insertIgnoringDuplicates(List<Row> rows) {
        jdbc.batchUpdate(INSERT_IGNORING_DUPLICATES, rows, rows.size(), (ps, row) -> {
            ps.setString(1, row.deviceId());
            ps.setObject(2, OffsetDateTime.ofInstant(row.at(), ZoneOffset.UTC));
            ps.setString(3, row.zoneId());
            ps.setObject(4, row.people(), Types.INTEGER);
            ps.setObject(5, row.temperature(), Types.DOUBLE);
        });
    }

    /**
     * Keeps only the newest {@code keep} readings of each given device, in one statement for all of them.
     *
     * @param deviceIds devices to trim
     * @param keep number of newest readings to keep per device
     * @return number of deleted readings
     */
    public int trimToLatest(Collection<String> deviceIds, int keep) {
        return jdbc.update(con -> {
            final PreparedStatement ps = con.prepareStatement(TRIM_TO_LATEST);
            ps.setArray(1, con.createArrayOf("varchar", deviceIds.toArray()));
            ps.setInt(2, keep);
            return ps;
        });
    }

    /**
     * Refreshes devices in one batch: {@code last_seen} becomes the later of the stored and the given time, and an
     * {@code offline} device comes back {@code online} (other statuses are kept).
     *
     * @param latestSeen newest reading time per device id; iterate in key order (pass a sorted map) so concurrent
     *     batches lock device rows in the same order
     */
    public void refreshDevices(Map<String, Instant> latestSeen) {
        jdbc.batchUpdate(REFRESH_DEVICE, latestSeen.entrySet(), latestSeen.size(), (ps, entry) -> {
            ps.setObject(1, OffsetDateTime.ofInstant(entry.getValue(), ZoneOffset.UTC));
            ps.setString(2, entry.getKey());
        });
    }
}
