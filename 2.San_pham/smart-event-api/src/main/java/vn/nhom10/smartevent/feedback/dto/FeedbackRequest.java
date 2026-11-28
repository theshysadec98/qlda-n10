package vn.nhom10.smartevent.feedback.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import vn.nhom10.smartevent.common.Constants;

/**
 * Body of {@code POST /feedback} (FE {@code FeedbackInput}). {@code attendeeId} is accepted for contract parity but
 * ignored: the author is always the attendee linked to the caller's token.
 *
 * @param eventId event being reviewed
 * @param attendeeId ignored (the FE sends its own id)
 * @param nps 0..10, required
 * @param rating overall rating 1..5, required
 * @param comment free text, at most 1000 characters (absent is stored as empty)
 * @param sessionRatings optional per-session ratings
 */
public record FeedbackRequest(
        @NotBlank(message = Constants.Validation.EVENT_REQUIRED)
        String eventId,

        String attendeeId,

        @NotNull(message = Constants.Validation.NPS_INVALID)
        @Min(value = 0, message = Constants.Validation.NPS_INVALID)
        @Max(value = 10, message = Constants.Validation.NPS_INVALID)
        Integer nps,

        @NotNull(message = Constants.Validation.RATING_INVALID)
        @Min(value = 1, message = Constants.Validation.RATING_INVALID)
        @Max(value = 5, message = Constants.Validation.RATING_INVALID)
        Integer rating,

        @Size(max = Constants.Limits.FEEDBACK_COMMENT_MAX, message = Constants.Validation.COMMENT_TOO_LONG)
        String comment,

        List<@Valid @NotNull(message = Constants.Validation.SESSION_RATING_INVALID) SessionRatingDto> sessionRatings) {}
