package vn.nhom10.smartevent.feedback;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.common.security.Scope;
import vn.nhom10.smartevent.feedback.dto.FeedbackRequest;
import vn.nhom10.smartevent.feedback.dto.FeedbackResponse;

/**
 * {@code /feedback}. Organizer and admin read everything; an attendee reads and writes only its own feedback (the
 * {@code attendeeId} filter and the body author are replaced by the caller's linked attendee id).
 */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class FeedbackController {

    private final FeedbackService feedbackService;

    /**
     * Creates the controller.
     *
     * @param feedbackService feedback reads and submission
     */
    public FeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    /**
     * {@code GET /feedback?eventId=&attendeeId=}.
     *
     * @param eventId optional event filter
     * @param attendeeId optional author filter (ignored for attendees: always their own)
     * @param user caller
     * @return feedback, newest first
     */
    @GetMapping("/feedback")
    @PreAuthorize(Policies.FEEDBACK_READ)
    public List<FeedbackResponse> list(
            @RequestParam(required = false) String eventId,
            @RequestParam(required = false) String attendeeId,
            CurrentUser user) {
        return feedbackService.list(eventId, Scope.attendeeId(user, attendeeId));
    }

    /**
     * {@code GET /feedback/{id}}.
     *
     * @param id feedback id
     * @param user caller
     * @return the feedback; 404 when unknown or (for attendees) someone else's
     */
    @GetMapping("/feedback/{id}")
    @PreAuthorize(Policies.FEEDBACK_READ)
    public FeedbackResponse get(@PathVariable String id, CurrentUser user) {
        return feedbackService.get(id, Scope.attendeeId(user, null));
    }

    /**
     * {@code POST /feedback} (attendee, for itself).
     *
     * @param request survey
     * @param user caller (author and actor)
     * @return the stored feedback, 201
     */
    @PostMapping("/feedback")
    @PreAuthorize(Policies.FEEDBACK_SUBMIT)
    @ResponseStatus(HttpStatus.CREATED)
    public FeedbackResponse submit(@Valid @RequestBody FeedbackRequest request, CurrentUser user) {
        return feedbackService.submit(request, Scope.attendeeId(user, null), user.id());
    }
}
