package vn.nhom10.smartevent.iot;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.iot.DeviceRepository.DeviceRow;
import vn.nhom10.smartevent.iot.ReadingBatchWriter.Row;
import vn.nhom10.smartevent.iot.dto.DeviceResponse;
import vn.nhom10.smartevent.iot.dto.IotMapper;
import vn.nhom10.smartevent.iot.dto.ReadingRequest;
import vn.nhom10.smartevent.iot.dto.ReadingResponse;
import vn.nhom10.smartevent.iot.dto.ZoneResponse;

/** Devices, zones and readings (FE {@code api.iot}, mock {@code iot.ts}). */
@Service
@Transactional(readOnly = true)
public class IotService {

    private final DeviceRepository devices;
    private final ZoneRepository zones;
    private final ReadingRepository readings;
    private final ReadingBatchWriter writer;
    private final Clock clock;

    /**
     * Creates the service.
     *
     * @param devices device repository
     * @param zones zone repository
     * @param readings reading repository
     * @param writer batch writer of the ingest
     * @param clock business clock (rejects readings from the future)
     */
    public IotService(
            DeviceRepository devices,
            ZoneRepository zones,
            ReadingRepository readings,
            ReadingBatchWriter writer,
            Clock clock) {
        this.devices = devices;
        this.zones = zones;
        this.readings = readings;
        this.writer = writer;
        this.clock = clock;
    }

    /**
     * Lists devices.
     *
     * @param eventId event filter, {@code null} for all
     * @param zoneId zone filter, {@code null} for all
     * @return devices ordered by id
     */
    public List<DeviceResponse> devices(@Nullable String eventId, @Nullable String zoneId) {
        return devices.findRows(eventId, zoneId).stream()
                .map(IotMapper::toResponse)
                .toList();
    }

    /**
     * Returns one device.
     *
     * @param id device id
     * @return the device
     * @throws ApiException 404 {@code "Không tìm thấy thiết bị"} when unknown
     */
    public DeviceResponse device(String id) {
        return devices.findById(id)
                .map(IotMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.DEVICE));
    }

    /**
     * Lists zones.
     *
     * @param eventId event filter, {@code null} for all
     * @return zones ordered by name, id
     */
    public List<ZoneResponse> zones(@Nullable String eventId) {
        return zones.findRows(eventId).stream().map(IotMapper::toResponse).toList();
    }

    /**
     * Lists the stored readings of an event's zones.
     *
     * @param eventId event whose zones are included
     * @param zoneId zone filter, {@code null} for all zones of the event
     * @return readings oldest first
     */
    public List<ReadingResponse> readings(String eventId, @Nullable String zoneId) {
        return readings.findRows(eventId, zoneId).stream()
                .map(IotMapper::toResponse)
                .toList();
    }

    /**
     * Stores simulator readings. The zone of each reading is the zone of its device (a client {@code zoneId} is never
     * read); a reading whose {@code (device, time)} already exists is ignored; every touched device gets
     * {@code lastSeen = max(stored, newest reading)} and an offline device comes back online; finally each touched
     * device keeps only its newest {@value Constants.Limits#READINGS_PER_DEVICE} readings. Not audited. All or
     * nothing: an unknown device rejects the whole batch.
     *
     * @param request readings to store (may be empty)
     * @throws ApiException 400 {@code "Thiết bị không tồn tại"} for an unknown device, {@code "Thời điểm đo không
     *     được ở tương lai"} for a reading more than 5 minutes ahead of the clock, or when the batch is larger than
     *     {@value Constants.Limits#READINGS_BATCH_MAX}
     */
    @Transactional
    public void ingestReadings(List<ReadingRequest> request) {
        if (request.isEmpty()) {
            return;
        }
        if (request.size() > Constants.Limits.READINGS_BATCH_MAX) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.READINGS_TOO_MANY);
        }
        final Map<String, String> zoneByDevice =
                devices
                        .findRowsByIds(request.stream()
                                .map(ReadingRequest::deviceId)
                                .distinct()
                                .toList())
                        .stream()
                        .collect(Collectors.toMap(DeviceRow::getId, DeviceRow::getZoneId, (first, second) -> first));
        final Instant newestAllowed = clock.instant().plus(Constants.Limits.READING_FUTURE_SKEW);
        final Map<String, Instant> latestSeen = new TreeMap<>();
        final List<Row> rows = request.stream()
                .map(r -> {
                    final String zoneId = zoneByDevice.get(r.deviceId());
                    if (zoneId == null) {
                        throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.UNKNOWN_DEVICE);
                    }
                    if (r.at().isAfter(newestAllowed)) {
                        throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.READING_IN_FUTURE);
                    }
                    latestSeen.merge(r.deviceId(), r.at(), (a, b) -> a.isAfter(b) ? a : b);
                    return new Row(r.deviceId(), zoneId, r.at(), r.people(), r.temperature());
                })
                .collect(Collectors.toList());
        writer.insertIgnoringDuplicates(rows);
        writer.refreshDevices(latestSeen);
        writer.trimToLatest(latestSeen.keySet(), Constants.Limits.READINGS_PER_DEVICE);
    }
}
