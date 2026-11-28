package vn.nhom10.smartevent.attendee;

import jakarta.validation.constraints.Size;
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
import vn.nhom10.smartevent.attendee.dto.AttendeeImportRow;
import vn.nhom10.smartevent.attendee.dto.AttendeeResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.common.security.Scope;

/**
 * {@code /attendees} and {@code /events/{eventId}/attendees/import}. An attendee reaches only its own profile
 * (others are 404) and its own schedule (others are 403).
 */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class AttendeeController {

    private final AttendeeService attendeeService;

    /**
     * Creates the controller.
     *
     * @param attendeeService attendee service
     */
    public AttendeeController(AttendeeService attendeeService) {
        this.attendeeService = attendeeService;
    }

    /**
     * {@code GET /attendees?eventId=&segment=}.
     *
     * @param eventId optional event filter
     * @param segment optional segment code filter
     * @return attendees with interests and schedules
     */
    @GetMapping("/attendees")
    @PreAuthorize(Policies.ATTENDEES_LIST)
    public List<AttendeeResponse> list(
            @RequestParam(required = false) String eventId, @RequestParam(required = false) Segment segment) {
        return attendeeService.list(eventId, segment);
    }

    /**
     * {@code GET /attendees/{id}}.
     *
     * @param id attendee id
     * @param user caller
     * @return the attendee; 404 when unknown or (for an attendee) not itself
     */
    @GetMapping("/attendees/{id}")
    @PreAuthorize(Policies.ATTENDEE_READ)
    public AttendeeResponse get(@PathVariable String id, CurrentUser user) {
        return attendeeService.get(id, Scope.attendeeId(user, null));
    }

    /**
     * {@code POST /attendees/{id}/schedule/{sessionId}/toggle}.
     *
     * @param id attendee id
     * @param sessionId session to add or remove
     * @param user caller (audit actor; attendee ownership)
     * @return the updated attendee
     */
    @PostMapping("/attendees/{id}/schedule/{sessionId}/toggle")
    @PreAuthorize(Policies.ATTENDEE_SCHEDULE)
    public AttendeeResponse toggleSchedule(@PathVariable String id, @PathVariable String sessionId, CurrentUser user) {
        return attendeeService.toggleSchedule(id, sessionId, user.id(), Scope.attendeeId(user, null));
    }

    /**
     * {@code POST /events/{eventId}/attendees/import} with a JSON array of at most
     * {@value Constants.Limits#IMPORT_MAX_ROWS} rows (more: 400 {@code "Mỗi lần nhập tối đa 1000 người tham dự"});
     * all or nothing.
     *
     * @param eventId target event
     * @param rows rows in file order
     * @param user caller (audit actor)
     * @return the created attendees, status 201
     */
    @PostMapping("/events/{eventId}/attendees/import")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Policies.ATTENDEES_MANAGE)
    public List<AttendeeResponse> importMany(
            @PathVariable String eventId,
            @RequestBody
                    @Size(max = Constants.Limits.IMPORT_MAX_ROWS, message = Constants.Validation.IMPORT_TOO_MANY_ROWS)
                    List<AttendeeImportRow> rows,
            CurrentUser user) {
        return attendeeService.importMany(eventId, rows, user.id());
    }
}
