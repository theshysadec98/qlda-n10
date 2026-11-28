package vn.nhom10.smartevent.feedback.dto;

import java.util.List;
import vn.nhom10.smartevent.feedback.FeedbackFields;

/** Maps feedback entities / projection rows to their FE-shaped responses. */
public final class FeedbackMapper {

    private FeedbackMapper() {}

    /**
     * Maps a feedback together with its session ratings.
     *
     * @param feedback entity or projection row
     * @param sessionRatings ratings of that feedback in stored order
     * @return response
     */
    public static FeedbackResponse toResponse(FeedbackFields feedback, List<SessionRatingDto> sessionRatings) {
        return new FeedbackResponse(
                feedback.getId(),
                feedback.getEventId(),
                feedback.getAttendeeId(),
                feedback.getNps(),
                feedback.getRating(),
                feedback.getComment(),
                sessionRatings,
                feedback.getCreatedAt());
    }
}
