package vn.nhom10.smartevent.analytics;

import java.time.LocalDate;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.analytics.dto.FeedbackSummaryResponse;
import vn.nhom10.smartevent.analytics.dto.ForecastPointResponse;
import vn.nhom10.smartevent.analytics.dto.SessionRecommendationResponse;
import vn.nhom10.smartevent.analytics.dto.StaffingSuggestionResponse;
import vn.nhom10.smartevent.analytics.rule.AttendanceForecast;
import vn.nhom10.smartevent.analytics.rule.FeedbackSummarizer;
import vn.nhom10.smartevent.analytics.rule.FeedbackSummarizer.FeedbackText;
import vn.nhom10.smartevent.analytics.rule.SessionRecommender;
import vn.nhom10.smartevent.analytics.rule.SessionRecommender.Pick;
import vn.nhom10.smartevent.analytics.rule.SessionRecommender.SessionSlot;
import vn.nhom10.smartevent.analytics.rule.StaffingAdvisor;
import vn.nhom10.smartevent.analytics.rule.StaffingAdvisor.PeopleReading;
import vn.nhom10.smartevent.analytics.rule.StaffingAdvisor.ShiftSlot;
import vn.nhom10.smartevent.analytics.rule.StaffingAdvisor.ZoneRef;
import vn.nhom10.smartevent.attendee.Attendee;
import vn.nhom10.smartevent.attendee.AttendeeRepository;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.persistence.OwnedValueRow;
import vn.nhom10.smartevent.common.time.DateRanges;
import vn.nhom10.smartevent.event.Event;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.feedback.FeedbackRepository;
import vn.nhom10.smartevent.iot.ReadingRepository;
import vn.nhom10.smartevent.iot.ReadingRepository.ReadingRow;
import vn.nhom10.smartevent.iot.ZoneRepository;
import vn.nhom10.smartevent.program.SessionFields;
import vn.nhom10.smartevent.program.SessionRepository;
import vn.nhom10.smartevent.program.SessionRepository.SessionRow;
import vn.nhom10.smartevent.program.dto.ProgramMapper;
import vn.nhom10.smartevent.staff.ShiftRepository;

/**
 * Simulated AI insights (FE {@code api.ai} except {@code chat}): loads the data each rule of
 * {@code analytics.rule} needs with projections and batch queries, then delegates the computation.
 */
@Service
@Transactional(readOnly = true)
public class AiService {

    private final EventRepository events;
    private final AttendeeRepository attendees;
    private final SessionRepository sessions;
    private final ZoneRepository zones;
    private final ShiftRepository shifts;
    private final ReadingRepository readings;
    private final FeedbackRepository feedback;

    /**
     * Creates the service.
     *
     * @param events events
     * @param attendees attendees (registrations, interests, schedules)
     * @param sessions program sessions
     * @param zones floor-plan zones
     * @param shifts staff shifts
     * @param readings IoT readings
     * @param feedback feedback
     */
    public AiService(
            EventRepository events,
            AttendeeRepository attendees,
            SessionRepository sessions,
            ZoneRepository zones,
            ShiftRepository shifts,
            ReadingRepository readings,
            FeedbackRepository feedback) {
        this.events = events;
        this.attendees = attendees;
        this.sessions = sessions;
        this.zones = zones;
        this.shifts = shifts;
        this.readings = readings;
        this.feedback = feedback;
    }

    /**
     * Attendance forecast up to the event day (FE {@code forecastAttendance}).
     *
     * @param eventId event id
     * @return daily points; empty when nobody registered
     * @throws ApiException 404 when the event does not exist
     */
    public List<ForecastPointResponse> forecast(String eventId) {
        final Event event = events.findById(eventId).orElseThrow(() -> ApiException.notFound(Constants.Labels.EVENT));
        final List<LocalDate> days = attendees.findCreatedAtByEventId(eventId).stream()
                .map(DateRanges::localDate)
                .toList();
        return AttendanceForecast.forecast(DateRanges.localDate(event.getStartAt()), days);
    }

    /**
     * Sessions of the attendee's event matching its interests (FE {@code recommendSessions}).
     *
     * @param attendeeId attendee id (already scoped to the caller for attendees)
     * @param limit maximum number of recommendations; {@code null} = {@value Constants.Limits#RECOMMENDATIONS_DEFAULT}
     * @return recommendations, best first
     * @throws ApiException 400 when {@code limit} is negative; 404 when the attendee does not exist
     */
    public List<SessionRecommendationResponse> recommendations(String attendeeId, @Nullable Integer limit) {
        final int max = Objects.requireNonNullElse(limit, Constants.Limits.RECOMMENDATIONS_DEFAULT);
        if (max < 0) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.LIMIT_NEGATIVE);
        }
        final Attendee attendee =
                attendees.findById(attendeeId).orElseThrow(() -> ApiException.notFound(Constants.Labels.ATTENDEE));
        final List<String> scheduleIds = attendee.getScheduleSessionIds();
        final Set<String> scheduled = Set.copyOf(scheduleIds);
        final List<SessionSlot> schedule = scheduleIds.isEmpty()
                ? Collections.emptyList()
                : sessions.findRowsByIds(scheduled).stream()
                        .map(AiService::slot)
                        .toList();
        final Map<String, SessionRow> candidates = sessions.findRows(attendee.getEventId(), null).stream()
                .filter(s -> !scheduled.contains(s.getId()))
                .collect(Collectors.toMap(SessionRow::getId, s -> s, (a, b) -> a, LinkedHashMap::new));

        final List<Pick> picks = SessionRecommender.recommend(
                attendee.getInterests(),
                schedule,
                candidates.values().stream().map(AiService::slot).toList(),
                max);
        if (picks.isEmpty()) {
            return Collections.emptyList();
        }
        final Map<String, List<String>> speakers =
                speakersBySession(picks.stream().map(Pick::sessionId).toList());
        return picks.stream()
                .map(p -> new SessionRecommendationResponse(
                        ProgramMapper.toResponse(
                                candidates.get(p.sessionId()),
                                speakers.getOrDefault(p.sessionId(), Collections.emptyList())),
                        p.score(),
                        p.reason()))
                .toList();
    }

    /**
     * Understaffed zones of an event from the latest people reading per zone (FE {@code suggestStaffing}).
     *
     * @param eventId event id (an unknown event simply has no zones, as in the FE)
     * @return suggestions in zone order
     */
    public List<StaffingSuggestionResponse> staffing(String eventId) {
        final List<ZoneRef> zoneRefs = zones.findByEventIdOrderByIdAsc(eventId).stream()
                .map(z -> new ZoneRef(z.getId(), z.getName()))
                .toList();
        if (zoneRefs.isEmpty()) {
            return Collections.emptyList();
        }
        final Map<String, PeopleReading> latest = readings.findLatestPeoplePerZone(eventId).stream()
                .collect(Collectors.toMap(
                        ReadingRow::getZoneId, r -> new PeopleReading(r.getAt(), r.getPeople()), (a, b) -> a));
        final List<ShiftSlot> shiftSlots = shifts.findRows(eventId, null, null).stream()
                .map(s -> new ShiftSlot(s.getStaffId(), s.getZoneId(), s.getStartAt(), s.getEndAt()))
                .toList();
        return StaffingAdvisor.suggest(zoneRefs, latest, shiftSlots);
    }

    /**
     * Keyword summary of an event's feedback (FE {@code summarizeFeedback}).
     *
     * @param eventId event id (an unknown event has no feedback, as in the FE)
     * @return summary
     */
    public FeedbackSummaryResponse feedbackSummary(String eventId) {
        final List<FeedbackText> rows = feedback.findRows(eventId, null).stream()
                .map(f -> new FeedbackText(f.getNps(), f.getRating(), f.getComment()))
                .toList();
        return FeedbackSummarizer.summarize(rows);
    }

    private static SessionSlot slot(SessionFields s) {
        return new SessionSlot(s.getId(), s.getTrack(), s.getStartAt(), s.getEndAt());
    }

    private Map<String, List<String>> speakersBySession(Collection<String> sessionIds) {
        return sessions.findSpeakerIds(sessionIds).stream()
                .collect(Collectors.groupingBy(
                        OwnedValueRow::getOwnerId, Collectors.mapping(OwnedValueRow::getValue, Collectors.toList())));
    }
}
