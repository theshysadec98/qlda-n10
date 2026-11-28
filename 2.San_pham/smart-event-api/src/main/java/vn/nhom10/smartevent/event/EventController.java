package vn.nhom10.smartevent.event;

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
import vn.nhom10.smartevent.event.dto.EventCreateRequest;
import vn.nhom10.smartevent.event.dto.EventResponse;

/**
 * {@code /events}. Reads are open to every authenticated role because every role's layout has the event
 * switcher; creation needs {@code events:manage}.
 */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class EventController {

    private final EventService eventService;

    /**
     * Creates the controller.
     *
     * @param eventService event service
     */
    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    /**
     * {@code GET /events?status=}.
     *
     * @param status optional status code filter ({@code draft}, {@code published}, ...)
     * @return events ordered by start
     */
    @GetMapping("/events")
    @PreAuthorize(Policies.AUTHENTICATED)
    public List<EventResponse> list(@RequestParam(required = false) EventStatus status) {
        return eventService.list(status);
    }

    /**
     * {@code GET /events/{id}}.
     *
     * @param id event id
     * @return the event; 404 when unknown
     */
    @GetMapping("/events/{id}")
    @PreAuthorize(Policies.AUTHENTICATED)
    public EventResponse get(@PathVariable String id) {
        return eventService.get(id);
    }

    /**
     * {@code POST /events}.
     *
     * @param request validated body
     * @param user caller (audit actor)
     * @return the created event, status 201
     */
    @PostMapping("/events")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Policies.EVENTS_MANAGE)
    public EventResponse create(@Valid @RequestBody EventCreateRequest request, CurrentUser user) {
        return eventService.create(request, user.id());
    }
}
