package vn.nhom10.smartevent.analytics;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.analytics.dto.ChatRequest;
import vn.nhom10.smartevent.analytics.dto.ChatResponse;
import vn.nhom10.smartevent.analytics.dto.FeedbackSummaryResponse;
import vn.nhom10.smartevent.analytics.dto.ForecastPointResponse;
import vn.nhom10.smartevent.analytics.dto.SessionRecommendationResponse;
import vn.nhom10.smartevent.analytics.dto.StaffingSuggestionResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.common.security.Scope;

/**
 * {@code /ai/*}: the rule-based "AI" features of the FE {@code api.ai}. Insights for admin and organizer (organizer
 * analytics page); recommendations for the organizer and attendees (own only).
 */
@RestController
@RequestMapping(Constants.API_PREFIX + "/ai")
public class AiController {

    private final AiService aiService;
    private final AiChatService chatService;

    /**
     * Creates the controller.
     *
     * @param aiService forecast, recommendations, staffing, feedback summary
     * @param chatService assistant
     */
    public AiController(AiService aiService, AiChatService chatService) {
        this.aiService = aiService;
        this.chatService = chatService;
    }

    /**
     * {@code GET /ai/forecast?eventId=}.
     *
     * @param eventId event id
     * @return daily forecast points; 404 for an unknown event
     */
    @GetMapping("/forecast")
    @PreAuthorize(Policies.AI_INSIGHTS)
    public List<ForecastPointResponse> forecast(@RequestParam String eventId) {
        return aiService.forecast(eventId);
    }

    /**
     * {@code GET /ai/recommendations?attendeeId=&limit=}; an attendee always gets its own recommendations.
     *
     * @param attendeeId attendee id (ignored for attendees)
     * @param limit maximum number of recommendations (default 3)
     * @param user caller
     * @return recommendations; 404 for an unknown attendee, 400 for a negative limit
     */
    @GetMapping("/recommendations")
    @PreAuthorize(Policies.AI_RECOMMENDATIONS)
    public List<SessionRecommendationResponse> recommendations(
            @RequestParam String attendeeId, @RequestParam(required = false) Integer limit, CurrentUser user) {
        return aiService.recommendations(Scope.attendeeId(user, attendeeId), limit);
    }

    /**
     * {@code GET /ai/staffing?eventId=}.
     *
     * @param eventId event id
     * @return suggestions for understaffed zones
     */
    @GetMapping("/staffing")
    @PreAuthorize(Policies.AI_INSIGHTS)
    public List<StaffingSuggestionResponse> staffing(@RequestParam String eventId) {
        return aiService.staffing(eventId);
    }

    /**
     * {@code GET /ai/feedback-summary?eventId=}.
     *
     * @param eventId event id
     * @return keyword summary of the event's feedback
     */
    @GetMapping("/feedback-summary")
    @PreAuthorize(Policies.AI_INSIGHTS)
    public FeedbackSummaryResponse feedbackSummary(@RequestParam String eventId) {
        return aiService.feedbackSummary(eventId);
    }

    /**
     * {@code POST /ai/chat {eventId, question}}.
     *
     * @param request question
     * @return {@code {answer}}; 404 for an unknown event
     */
    @PostMapping("/chat")
    @PreAuthorize(Policies.AI_INSIGHTS)
    public ChatResponse chat(@Valid @RequestBody ChatRequest request) {
        return new ChatResponse(chatService.answer(request.eventId(), request.question()));
    }
}
