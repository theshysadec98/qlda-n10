package vn.nhom10.smartevent.attendee.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;
import java.util.List;
import vn.nhom10.smartevent.attendee.Segment;

/**
 * FE {@code Attendee} ({@code src/domain/attendee.ts}); {@code company} is omitted when absent.
 *
 * @param id attendee id
 * @param eventId event id
 * @param fullName full name
 * @param email e-mail
 * @param phone phone, empty when unknown
 * @param company company or null
 * @param segment marketing segment
 * @param createdAt registration time
 * @param interests interest tags in stored order
 * @param scheduleSessionIds sessions of the personal schedule in stored order
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record AttendeeResponse(
        String id,
        String eventId,
        String fullName,
        String email,
        String phone,
        String company,
        Segment segment,
        Instant createdAt,
        List<String> interests,
        List<String> scheduleSessionIds) {}
