package vn.nhom10.smartevent.attendee;

import java.time.Clock;
import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.attendee.AttendeeRepository.AttendeeRow;
import vn.nhom10.smartevent.attendee.dto.AttendeeImportRow;
import vn.nhom10.smartevent.attendee.dto.AttendeeMapper;
import vn.nhom10.smartevent.attendee.dto.AttendeeResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.common.persistence.OwnedValueRow;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.program.SessionRepository;

/** Attendees: listing, lookup, personal schedule and bulk import (FE {@code api.attendees}). */
@Service
@Transactional(readOnly = true)
public class AttendeeService {

    /** The FE's e-mail rule ({@code z.string().email()}, zod 3.25 {@code emailRegex}). */
    private static final Pattern EMAIL = Pattern.compile(
            "^(?!\\.)(?!.*\\.\\.)([A-Z0-9_'+\\-\\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\\-]*\\.)+[A-Z]{2,}$",
            Pattern.CASE_INSENSITIVE);

    private final AttendeeRepository attendees;
    private final EventRepository events;
    private final SessionRepository sessions;
    private final AuditService audit;
    private final IdGenerator ids;
    private final Clock clock;

    /**
     * Creates the service.
     *
     * @param attendees attendee repository
     * @param events event repository (import target check)
     * @param sessions session repository (schedule toggle check)
     * @param audit audit trail
     * @param ids id generator
     * @param clock business clock (registration time of imported attendees)
     */
    public AttendeeService(
            AttendeeRepository attendees,
            EventRepository events,
            SessionRepository sessions,
            AuditService audit,
            IdGenerator ids,
            Clock clock) {
        this.attendees = attendees;
        this.events = events;
        this.sessions = sessions;
        this.audit = audit;
        this.ids = ids;
        this.clock = clock;
    }

    /**
     * Lists attendees with their interests and schedules (three queries whatever the number of attendees).
     *
     * @param eventId event filter, {@code null} for all
     * @param segment segment filter, {@code null} for all
     * @return attendees ordered by registration time, then id
     */
    public List<AttendeeResponse> list(@Nullable String eventId, @Nullable Segment segment) {
        final List<AttendeeRow> rows = attendees.findRows(eventId, segment);
        if (rows.isEmpty()) {
            return Collections.emptyList();
        }
        final List<String> idList = rows.stream().map(AttendeeRow::getId).toList();
        final Map<String, List<String>> interests = byOwner(attendees.findInterests(idList));
        final Map<String, List<String>> schedules = byOwner(attendees.findScheduleSessionIds(idList));
        return rows.stream()
                .map(row -> AttendeeMapper.toResponse(
                        row,
                        interests.getOrDefault(row.getId(), Collections.emptyList()),
                        schedules.getOrDefault(row.getId(), Collections.emptyList())))
                .toList();
    }

    /**
     * Returns one attendee.
     *
     * @param id attendee id
     * @param scopeAttendeeId the caller's own attendee id when the caller is an attendee, otherwise {@code null}
     * @return the attendee
     * @throws ApiException 404 {@code "Không tìm thấy người tham dự"} when unknown or not the calling attendee
     */
    public AttendeeResponse get(String id, @Nullable String scopeAttendeeId) {
        if (scopeAttendeeId != null && !scopeAttendeeId.equals(id)) {
            throw attendeeNotFound();
        }
        return attendees.findById(id).map(AttendeeMapper::toResponse).orElseThrow(AttendeeService::attendeeNotFound);
    }

    /**
     * Adds the session to the attendee's personal schedule, or removes it when already there.
     *
     * @param attendeeId attendee whose schedule changes
     * @param sessionId session to toggle
     * @param actorId acting user, recorded in the audit log
     * @param ownAttendeeId the caller's own attendee id when the caller is an attendee, otherwise {@code null}
     * @return the updated attendee
     * @throws ApiException 403 when an attendee toggles another attendee's schedule; 404 unknown attendee, or
     *     session unknown or not in the attendee's event
     */
    @Transactional
    public AttendeeResponse toggleSchedule(
            String attendeeId, String sessionId, String actorId, @Nullable String ownAttendeeId) {
        if (ownAttendeeId != null && !ownAttendeeId.equals(attendeeId)) {
            throw new ApiException(ErrorCode.FORBIDDEN, Constants.Messages.FORBIDDEN);
        }
        final Attendee attendee = attendees.findById(attendeeId).orElseThrow(AttendeeService::attendeeNotFound);
        if (!sessions.existsByIdAndEventId(sessionId, attendee.getEventId())) {
            throw ApiException.notFound(Constants.Labels.SESSION);
        }
        attendee.toggleSession(sessionId);
        audit.record(actorId, AuditActions.SCHEDULE_TOGGLE, sessionId);
        return AttendeeMapper.toResponse(attendee);
    }

    /**
     * Imports attendees into an event, all or nothing: every row is validated first (name non-empty, valid e-mail),
     * then all are created with the mock defaults ({@code phone ""}, {@code segment standard}, no interests, empty
     * schedule, {@code createdAt} now).
     *
     * @param eventId target event
     * @param rows rows in file order
     * @param actorId acting user, recorded in the audit log
     * @return the created attendees in row order
     * @throws ApiException 404 {@code "Không tìm thấy sự kiện"}; 400 with detail = first bad row's message
     *     ({@code "Dòng N: họ tên hoặc email không hợp lệ"}) and {@code errors} = every bad row (1-based number
     *     to message); nothing is saved in either case
     */
    @Transactional
    public List<AttendeeResponse> importMany(String eventId, List<AttendeeImportRow> rows, String actorId) {
        if (!events.existsById(eventId)) {
            throw ApiException.notFound(Constants.Labels.EVENT);
        }
        final Map<String, String> errors = new LinkedHashMap<>();
        for (int i = 0; i < rows.size(); i++) {
            if (!isValid(rows.get(i))) {
                final int rowNumber = i + 1;
                errors.put(
                        String.valueOf(rowNumber),
                        String.format(Locale.ROOT, Constants.Messages.IMPORT_ROW_INVALID, rowNumber));
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(
                    ErrorCode.VALIDATION, errors.values().iterator().next(), errors);
        }
        final Instant now = clock.instant();
        final List<Attendee> created = attendees.saveAll(rows.stream()
                .map(row -> new Attendee(
                        ids.next(Constants.IdPrefixes.ATTENDEE),
                        eventId,
                        row.fullName(),
                        row.email(),
                        Objects.requireNonNullElse(row.phone(), ""),
                        row.company() == null || row.company().isEmpty() ? null : row.company(),
                        Objects.requireNonNullElse(row.segment(), Segment.STANDARD),
                        now,
                        Collections.emptyList(),
                        Collections.emptyList()))
                .toList());
        audit.record(actorId, AuditActions.ATTENDEE_IMPORT, eventId);
        return created.stream().map(AttendeeMapper::toResponse).toList();
    }

    /** FE row schema: {@code fullName} at least one character, {@code email} a valid address. */
    private static boolean isValid(@Nullable AttendeeImportRow row) {
        return row != null
                && row.fullName() != null
                && !row.fullName().isEmpty()
                && row.email() != null
                && EMAIL.matcher(row.email()).matches();
    }

    private static Map<String, List<String>> byOwner(List<OwnedValueRow> rows) {
        return rows.stream()
                .collect(Collectors.groupingBy(
                        OwnedValueRow::getOwnerId, Collectors.mapping(OwnedValueRow::getValue, Collectors.toList())));
    }

    private static ApiException attendeeNotFound() {
        return ApiException.notFound(Constants.Labels.ATTENDEE);
    }
}
