package vn.nhom10.smartevent.checkin.dto;

import java.time.Instant;
import vn.nhom10.smartevent.checkin.CheckInMethod;

/**
 * FE {@code CheckIn} ({@code src/domain/checkin.ts}).
 *
 * @param id check-in id
 * @param ticketId checked-in ticket
 * @param eventId event
 * @param method scan method
 * @param gate gate name
 * @param staffId scanning staff member, or the recording user id when no staff member is linked
 * @param at check-in time
 */
public record CheckInResponse(
        String id, String ticketId, String eventId, CheckInMethod method, String gate, String staffId, Instant at) {}
