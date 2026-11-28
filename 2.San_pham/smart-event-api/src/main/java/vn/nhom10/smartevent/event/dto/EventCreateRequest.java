package vn.nhom10.smartevent.event.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.Instant;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.event.EventStatus;

/**
 * Body of {@code POST /events} (FE {@code EventCreateInput}). The cross-field rule {@code endAt > startAt} is
 * checked by {@code EventService}.
 *
 * @param name display name
 * @param venue venue
 * @param startAt start
 * @param endAt end
 * @param capacity maximum attendees, greater than 0
 * @param status initial status; {@code draft} when absent
 * @param coverUrl optional cover image URL
 */
public record EventCreateRequest(
        @NotBlank(message = Constants.Validation.EVENT_NAME_REQUIRED)
        String name,

        @NotBlank(message = Constants.Validation.VENUE_REQUIRED)
        String venue,

        @NotNull(message = Constants.Validation.START_REQUIRED)
        Instant startAt,

        @NotNull(message = Constants.Validation.END_REQUIRED)
        Instant endAt,

        @NotNull(message = Constants.Validation.CAPACITY_REQUIRED)
        @Positive(message = Constants.Validation.CAPACITY_POSITIVE)
        Integer capacity,

        EventStatus status,
        String coverUrl) {}
