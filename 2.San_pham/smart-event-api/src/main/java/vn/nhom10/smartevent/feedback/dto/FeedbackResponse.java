package vn.nhom10.smartevent.feedback.dto;

import java.time.Instant;
import java.util.List;

/**
 * FE {@code Feedback} ({@code src/domain/feedback.ts}).
 *
 * @param id feedback id
 * @param eventId event
 * @param attendeeId author
 * @param nps 0..10
 * @param rating overall rating 1..5
 * @param comment free text
 * @param sessionRatings per-session ratings in submitted order
 * @param createdAt creation time
 */
public record FeedbackResponse(
        String id,
        String eventId,
        String attendeeId,
        int nps,
        int rating,
        String comment,
        List<SessionRatingDto> sessionRatings,
        Instant createdAt) {}
