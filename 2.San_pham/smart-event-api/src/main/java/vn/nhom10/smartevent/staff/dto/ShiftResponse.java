package vn.nhom10.smartevent.staff.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;

/**
 * FE {@code Shift} ({@code src/domain/staff.ts}); {@code attendedAt} is omitted when absent.
 *
 * @param id shift id
 * @param staffId staff member
 * @param zoneId zone
 * @param startAt start
 * @param endAt end
 * @param attendedAt attendance time or null
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ShiftResponse(
        String id, String staffId, String zoneId, Instant startAt, Instant endAt, Instant attendedAt) {}
