package vn.nhom10.smartevent.event;

import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.common.text.Slugs;
import vn.nhom10.smartevent.event.dto.EventCreateRequest;
import vn.nhom10.smartevent.event.dto.EventMapper;
import vn.nhom10.smartevent.event.dto.EventResponse;

/** Events: listing, lookup and creation (FE {@code api.events}). */
@Service
@Transactional(readOnly = true)
public class EventService {

    /** Slug of a name with no alphanumeric character (FE {@code slugify} fallback). */
    private static final String SLUG_FALLBACK = "su-kien";

    private final EventRepository events;
    private final AuditService audit;
    private final IdGenerator ids;

    /**
     * Creates the service.
     *
     * @param events event repository
     * @param audit audit trail
     * @param ids id generator
     */
    public EventService(EventRepository events, AuditService audit, IdGenerator ids) {
        this.events = events;
        this.audit = audit;
        this.ids = ids;
    }

    /**
     * Lists events by start time.
     *
     * @param status status filter, {@code null} for all events
     * @return events ordered by start, then id
     */
    public List<EventResponse> list(@Nullable EventStatus status) {
        final List<EventRepository.EventRow> rows = status == null
                ? events.findAllByOrderByStartAtAscIdAsc()
                : events.findByStatusOrderByStartAtAscIdAsc(status);
        return rows.stream().map(EventMapper::toResponse).toList();
    }

    /**
     * Returns one event.
     *
     * @param id event id
     * @return the event
     * @throws ApiException 404 {@code "Không tìm thấy sự kiện"}
     */
    public EventResponse get(String id) {
        return events.findById(id)
                .map(EventMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.EVENT));
    }

    /**
     * Creates an event with a generated id and a unique slug; status defaults to {@code draft}. Field rules
     * (required, capacity &gt; 0) are enforced by bean validation at the controller.
     *
     * @param request validated body
     * @param actorId acting user, recorded in the audit log
     * @return the created event
     * @throws ApiException 400 {@code "Thời gian kết thúc phải sau thời gian bắt đầu"} when {@code endAt} is not
     *     after {@code startAt} (nothing is saved)
     */
    @Transactional
    public EventResponse create(EventCreateRequest request, String actorId) {
        if (!request.endAt().isAfter(request.startAt())) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.EVENT_END_BEFORE_START);
        }
        final String base = Slugs.slugify(request.name(), SLUG_FALLBACK);
        final String slug = Slugs.unique(base, new HashSet<>(events.findSlugsWithBase(base)));
        final Event event = events.save(new Event(
                ids.next(Constants.IdPrefixes.EVENT),
                request.name(),
                slug,
                request.venue(),
                request.startAt(),
                request.endAt(),
                Objects.requireNonNullElse(request.status(), EventStatus.DRAFT),
                request.capacity(),
                request.coverUrl()));
        audit.record(actorId, AuditActions.EVENT_CREATE, request.name());
        return EventMapper.toResponse(event);
    }
}
