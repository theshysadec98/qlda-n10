package vn.nhom10.smartevent.staff.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import vn.nhom10.smartevent.staff.StaffPosition;

/**
 * FE {@code Staff} ({@code src/domain/staff.ts}).
 *
 * @param id staff id
 * @param eventId event
 * @param fullName full name
 * @param phone phone number
 * @param position position on the floor
 * @param isVolunteer whether the member is a volunteer (JSON name pinned so the {@code is} prefix is kept)
 */
public record StaffResponse(
        String id,
        String eventId,
        String fullName,
        String phone,
        StaffPosition position,
        @JsonProperty("isVolunteer") boolean isVolunteer) {}
