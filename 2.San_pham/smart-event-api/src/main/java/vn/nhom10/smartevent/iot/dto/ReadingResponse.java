package vn.nhom10.smartevent.iot.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;

/**
 * FE {@code Reading} ({@code src/domain/iot.ts}); {@code people} / {@code temperature} are omitted when the device
 * kind does not measure them (the FE schema accepts a missing key but not {@code null}).
 *
 * @param deviceId producing device
 * @param zoneId zone of the device
 * @param at measurement time
 * @param people people count or null
 * @param temperature temperature in Celsius or null
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ReadingResponse(String deviceId, String zoneId, Instant at, Integer people, Double temperature) {}
