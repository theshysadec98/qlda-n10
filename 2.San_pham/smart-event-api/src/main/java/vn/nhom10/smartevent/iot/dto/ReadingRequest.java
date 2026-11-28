package vn.nhom10.smartevent.iot.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import vn.nhom10.smartevent.common.Constants;

/**
 * One element of the {@code POST /readings} body (FE {@code Reading}). The FE also sends {@code zoneId}; it is
 * ignored because the server derives the zone from the device.
 *
 * @param deviceId producing device (must exist)
 * @param at measurement time
 * @param people people count, at least 0, or null
 * @param temperature temperature in Celsius or null
 */
public record ReadingRequest(
        @NotBlank(message = Constants.Validation.READING_DEVICE_REQUIRED)
        String deviceId,

        @NotNull(message = Constants.Validation.READING_AT_REQUIRED)
        Instant at,

        @Min(value = 0, message = Constants.Validation.READING_PEOPLE_INVALID)
        Integer people,

        Double temperature) {}
