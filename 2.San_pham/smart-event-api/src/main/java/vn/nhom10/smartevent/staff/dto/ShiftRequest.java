package vn.nhom10.smartevent.staff.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import vn.nhom10.smartevent.common.Constants;

/**
 * Body of {@code POST /shifts} (FE {@code ShiftInput}). Existence of staff/zone and the time range are checked by
 * {@code StaffService} in the mock order; overlapping shifts are allowed (the FE only warns).
 *
 * @param staffId staff member
 * @param zoneId zone
 * @param startAt start
 * @param endAt end, after {@code startAt}
 */
public record ShiftRequest(
        @NotBlank(message = Constants.Validation.STAFF_REQUIRED)
        String staffId,

        @NotBlank(message = Constants.Validation.ZONE_REQUIRED)
        String zoneId,

        @NotNull(message = Constants.Validation.SHIFT_START_REQUIRED)
        Instant startAt,

        @NotNull(message = Constants.Validation.SHIFT_END_REQUIRED)
        Instant endAt) {}
