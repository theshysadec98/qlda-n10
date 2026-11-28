package vn.nhom10.smartevent.staff.dto;

import vn.nhom10.smartevent.staff.ShiftFields;
import vn.nhom10.smartevent.staff.StaffFields;

/** Maps staff and shift entities / projection rows to their FE-shaped responses. */
public final class StaffMapper {

    private StaffMapper() {}

    /**
     * Maps a staff member.
     *
     * @param staff entity or projection row
     * @return response
     */
    public static StaffResponse toResponse(StaffFields staff) {
        return new StaffResponse(
                staff.getId(),
                staff.getEventId(),
                staff.getFullName(),
                staff.getPhone(),
                staff.getPosition(),
                staff.isVolunteer());
    }

    /**
     * Maps a shift.
     *
     * @param shift entity or projection row
     * @return response
     */
    public static ShiftResponse toResponse(ShiftFields shift) {
        return new ShiftResponse(
                shift.getId(),
                shift.getStaffId(),
                shift.getZoneId(),
                shift.getStartAt(),
                shift.getEndAt(),
                shift.getAttendedAt());
    }
}
