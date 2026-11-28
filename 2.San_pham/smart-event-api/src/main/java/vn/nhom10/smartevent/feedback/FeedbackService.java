package vn.nhom10.smartevent.feedback;

import java.time.Clock;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.attendee.AttendeeRepository;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.feedback.FeedbackRepository.FeedbackRow;
import vn.nhom10.smartevent.feedback.FeedbackRepository.SessionRatingRow;
import vn.nhom10.smartevent.feedback.dto.FeedbackMapper;
import vn.nhom10.smartevent.feedback.dto.FeedbackRequest;
import vn.nhom10.smartevent.feedback.dto.FeedbackResponse;
import vn.nhom10.smartevent.feedback.dto.SessionRatingDto;
import vn.nhom10.smartevent.program.SessionRepository;

/** Post-event feedback (FE {@code api.feedback}, mock {@code feedback.ts}). */
@Service
@Transactional(readOnly = true)
public class FeedbackService {

    private final FeedbackRepository feedback;
    private final EventRepository events;
    private final AttendeeRepository attendees;
    private final SessionRepository sessions;
    private final AuditService audit;
    private final IdGenerator ids;
    private final Clock clock;

    /**
     * Creates the service.
     *
     * @param feedback feedback repository
     * @param events event repository
     * @param attendees attendee repository
     * @param sessions session repository (rated sessions must belong to the event)
     * @param audit audit trail
     * @param ids id generator
     * @param clock business clock giving the creation time
     */
    public FeedbackService(
            FeedbackRepository feedback,
            EventRepository events,
            AttendeeRepository attendees,
            SessionRepository sessions,
            AuditService audit,
            IdGenerator ids,
            Clock clock) {
        this.feedback = feedback;
        this.events = events;
        this.attendees = attendees;
        this.sessions = sessions;
        this.audit = audit;
        this.ids = ids;
        this.clock = clock;
    }

    /**
     * Lists feedback, newest first, session ratings loaded in one extra query.
     *
     * @param eventId event filter, {@code null} for all
     * @param attendeeId author filter (forced to the caller's own id for attendees), {@code null} for all
     * @return feedback ordered by creation time descending
     */
    public List<FeedbackResponse> list(@Nullable String eventId, @Nullable String attendeeId) {
        final List<FeedbackRow> rows = feedback.findRows(eventId, attendeeId);
        if (rows.isEmpty()) {
            return Collections.emptyList();
        }
        final Map<String, List<SessionRatingDto>> ratings =
                feedback
                        .findSessionRatings(
                                rows.stream().map(FeedbackRow::getId).toList())
                        .stream()
                        .collect(Collectors.groupingBy(
                                SessionRatingRow::getFeedbackId,
                                Collectors.mapping(
                                        r -> new SessionRatingDto(r.getSessionId(), r.getRating()),
                                        Collectors.toList())));
        return rows.stream()
                .map(row -> FeedbackMapper.toResponse(row, ratings.getOrDefault(row.getId(), Collections.emptyList())))
                .toList();
    }

    /**
     * Returns one feedback.
     *
     * @param id feedback id
     * @param attendeeId when not {@code null} only this author's feedback is visible (attendees)
     * @return the feedback
     * @throws ApiException 404 {@code "Không tìm thấy phản hồi"} when unknown or written by someone else
     */
    public FeedbackResponse get(String id, @Nullable String attendeeId) {
        return feedback.findById(id)
                .filter(found -> attendeeId == null || attendeeId.equals(found.getAttendeeId()))
                .map(found -> FeedbackMapper.toResponse(found, toDtos(found.getSessionRatings())))
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.FEEDBACK));
    }

    /**
     * Stores a survey for the attendee behind the token, in the mock order of checks: event exists, attendee
     * exists (and is registered for that event), then every rated session belongs to the event. A missing comment is
     * stored as empty (the column is not null). Audits {@code Gửi phản hồi} (target = event id).
     *
     * @param request survey; its {@code attendeeId} is ignored
     * @param attendeeId author, taken from the caller's token
     * @param actorId acting user (audit)
     * @return the stored feedback
     * @throws ApiException 404 {@code "Không tìm thấy sự kiện"} / {@code "Không tìm thấy người tham dự"}; 400
     *     {@code "Phiên không thuộc sự kiện này"}
     */
    @Transactional
    public FeedbackResponse submit(FeedbackRequest request, String attendeeId, String actorId) {
        if (!events.existsById(request.eventId())) {
            throw ApiException.notFound(Constants.Labels.EVENT);
        }
        if (!attendees.existsByIdAndEventId(attendeeId, request.eventId())) {
            throw ApiException.notFound(Constants.Labels.ATTENDEE);
        }
        final List<SessionRatingDto> ratings =
                Objects.requireNonNullElse(request.sessionRatings(), Collections.<SessionRatingDto>emptyList());
        requireSessionsInEvent(ratings, request.eventId());
        final Feedback saved = feedback.save(new Feedback(
                ids.next(Constants.IdPrefixes.FEEDBACK),
                request.eventId(),
                attendeeId,
                request.nps(),
                request.rating(),
                Objects.requireNonNullElse(request.comment(), ""),
                clock.instant(),
                ratings.stream()
                        .map(r -> new SessionRating(r.sessionId(), r.rating()))
                        .toList()));
        audit.record(actorId, AuditActions.FEEDBACK_SUBMIT, request.eventId());
        return FeedbackMapper.toResponse(saved, ratings);
    }

    private void requireSessionsInEvent(List<SessionRatingDto> ratings, String eventId) {
        final Collection<String> sessionIds =
                ratings.stream().map(SessionRatingDto::sessionId).distinct().toList();
        if (sessionIds.size() != ratings.size()) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.DUPLICATE_SESSION_RATING);
        }
        if (!sessionIds.isEmpty() && sessions.countByIdInAndEventId(sessionIds, eventId) != sessionIds.size()) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.SESSION_NOT_IN_EVENT);
        }
    }

    private static List<SessionRatingDto> toDtos(List<SessionRating> ratings) {
        return ratings.stream()
                .map(r -> new SessionRatingDto(r.getSessionId(), r.getRating()))
                .toList();
    }
}
