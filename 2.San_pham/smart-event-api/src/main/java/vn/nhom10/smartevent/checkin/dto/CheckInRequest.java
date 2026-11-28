package vn.nhom10.smartevent.checkin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import vn.nhom10.smartevent.checkin.CheckInMethod;
import vn.nhom10.smartevent.common.Constants;

/**
 * Body of {@code POST /checkins} (FE {@code CheckInInput}). A blank {@code code} is not a 400: it is answered with
 * {@code ok: false, reason: "empty"} like the mock; only a missing property is malformed.
 *
 * @param code scanned/typed ticket code (trimmed, case-insensitive)
 * @param eventId event being checked in
 * @param method scan method
 * @param gate gate name
 * @param staffId scanning staff member. Ignored for staff callers (always their own id). For organizers it is optional:
 * an id that is not a real staff member (e.g. the organizer's own user id) is stored as no staff and the recorder (the
 * JWT user) is shown instead
 */
public record CheckInRequest(
        @NotNull(message = Constants.Validation.CHECKIN_CODE_REQUIRED)
        String code,

        @NotBlank(message = Constants.Validation.EVENT_REQUIRED)
        String eventId,

        @NotNull(message = Constants.Validation.CHECKIN_METHOD_REQUIRED)
        CheckInMethod method,

        @NotBlank(message = Constants.Validation.GATE_REQUIRED)
        @Size(max = Constants.Limits.GATE_MAX, message = Constants.Validation.GATE_TOO_LONG)
        String gate,

        String staffId) {}
