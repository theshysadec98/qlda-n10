package vn.nhom10.smartevent.iot.dto;

import java.time.Instant;
import vn.nhom10.smartevent.iot.DeviceKind;
import vn.nhom10.smartevent.iot.DeviceStatus;

/**
 * FE {@code Device} ({@code src/domain/iot.ts}).
 *
 * @param id device id
 * @param eventId event
 * @param zoneId zone the device is installed in
 * @param kind device kind (lower-case code)
 * @param status connectivity status (lower-case code)
 * @param lastSeen last report time
 */
public record DeviceResponse(
        String id, String eventId, String zoneId, DeviceKind kind, DeviceStatus status, Instant lastSeen) {}
