package vn.nhom10.smartevent.checkin.dto;

import java.util.Objects;
import vn.nhom10.smartevent.checkin.CheckInFields;

/** Maps check-in entities and list projection rows to their FE-shaped response. */
public final class CheckInMapper {

    private CheckInMapper() {}

    /**
     * Maps a check-in. The FE type requires a {@code staffId} string, so a scan without a staff member shows the
     * recording user id instead ({@code staff_id ?? checked_in_by}).
     *
     * @param checkIn entity or projection row
     * @return response
     */
    public static CheckInResponse toResponse(CheckInFields checkIn) {
        return new CheckInResponse(
                checkIn.getId(),
                checkIn.getTicketId(),
                checkIn.getEventId(),
                checkIn.getMethod(),
                checkIn.getGate(),
                Objects.requireNonNullElse(checkIn.getStaffId(), checkIn.getCheckedInBy()),
                checkIn.getAt());
    }
}
