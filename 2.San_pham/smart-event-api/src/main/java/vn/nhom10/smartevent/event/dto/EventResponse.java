package vn.nhom10.smartevent.event.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;
import vn.nhom10.smartevent.event.EventStatus;

/**
 * FE {@code Event} ({@code src/domain/event.ts}); {@code coverUrl} is omitted when absent (the FE schema accepts a
 * missing key, not {@code null}).
 *
 * @param id event id
 * @param name display name
 * @param slug URL slug
 * @param venue venue
 * @param startAt start (ISO-8601 instant)
 * @param endAt end (ISO-8601 instant)
 * @param status lifecycle status (lower-case code)
 * @param capacity maximum attendees
 * @param coverUrl cover image URL or null
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record EventResponse(
        String id,
        String name,
        String slug,
        String venue,
        Instant startAt,
        Instant endAt,
        EventStatus status,
        int capacity,
        String coverUrl) {}
