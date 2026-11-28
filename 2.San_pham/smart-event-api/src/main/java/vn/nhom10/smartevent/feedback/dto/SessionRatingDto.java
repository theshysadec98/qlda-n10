package vn.nhom10.smartevent.feedback.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import vn.nhom10.smartevent.common.Constants;

/**
 * Rating of one session, used both in the {@code POST /feedback} body and in responses (FE
 * {@code Feedback.sessionRatings[]}).
 *
 * @param sessionId rated session (must belong to the feedback's event)
 * @param rating 1..5
 */
public record SessionRatingDto(
        @NotBlank(message = Constants.Validation.SESSION_RATING_INVALID)
        String sessionId,

        @NotNull(message = Constants.Validation.SESSION_RATING_INVALID)
        @Min(value = 1, message = Constants.Validation.SESSION_RATING_INVALID)
        @Max(value = 5, message = Constants.Validation.SESSION_RATING_INVALID)
        Integer rating) {}
