package vn.nhom10.smartevent.analytics.dto;

import vn.nhom10.smartevent.program.dto.SessionResponse;

/**
 * A recommended session (FE {@code SessionRecommendation}).
 *
 * @param session the session, shaped like {@code GET /sessions}
 * @param score number of the attendee's interests matching the track
 * @param reason Vietnamese explanation (FE wording)
 */
public record SessionRecommendationResponse(SessionResponse session, int score, String reason) {}
