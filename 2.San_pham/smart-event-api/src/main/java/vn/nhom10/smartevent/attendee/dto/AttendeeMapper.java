package vn.nhom10.smartevent.attendee.dto;

import java.util.List;
import vn.nhom10.smartevent.attendee.Attendee;
import vn.nhom10.smartevent.attendee.AttendeeFields;

/** Maps attendees (entity or list projection row plus its collections) to {@link AttendeeResponse}. */
public final class AttendeeMapper {

    private AttendeeMapper() {}

    /**
     * Maps an attendee whose collections were loaded separately (list: batch queries).
     *
     * @param attendee entity or projection row
     * @param interests interests in stored order
     * @param scheduleSessionIds scheduled sessions in stored order
     * @return response
     */
    public static AttendeeResponse toResponse(
            AttendeeFields attendee, List<String> interests, List<String> scheduleSessionIds) {
        return new AttendeeResponse(
                attendee.getId(),
                attendee.getEventId(),
                attendee.getFullName(),
                attendee.getEmail(),
                attendee.getPhone(),
                attendee.getCompany(),
                attendee.getSegment(),
                attendee.getCreatedAt(),
                interests,
                scheduleSessionIds);
    }

    /**
     * Maps an entity with its own collections.
     *
     * @param attendee entity
     * @return response
     */
    public static AttendeeResponse toResponse(Attendee attendee) {
        return toResponse(
                attendee, List.copyOf(attendee.getInterests()), List.copyOf(attendee.getScheduleSessionIds()));
    }
}
