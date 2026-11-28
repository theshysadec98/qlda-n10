package vn.nhom10.smartevent.checkin;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.checkin.dto.CheckInRequest;
import vn.nhom10.smartevent.checkin.dto.CheckInResponse;
import vn.nhom10.smartevent.checkin.dto.CheckInResultResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.common.security.Scope;

/**
 * {@code /checkins}. Reads are event-wide for every allowed role (the staff check-in screen counts all scans of the
 * event); {@code staffId} is only an optional filter. On a scan, staff users are always recorded under their own
 * linked staff id (body ignored); for organizers the body's {@code staffId} is kept only if it is an existing staff
 * member. The recording user ({@code checked_in_by}) always comes from the JWT.
 */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class CheckInController {

    private final CheckInService checkInService;

    /**
     * Creates the controller.
     *
     * @param checkInService check-in service
     */
    public CheckInController(CheckInService checkInService) {
        this.checkInService = checkInService;
    }

    /**
     * {@code GET /checkins?eventId=&staffId=}.
     *
     * @param eventId optional event filter
     * @param staffId optional staff filter
     * @return check-ins, newest first
     */
    @GetMapping("/checkins")
    @PreAuthorize(Policies.CHECKINS_READ)
    public List<CheckInResponse> list(
            @RequestParam(required = false) String eventId, @RequestParam(required = false) String staffId) {
        return checkInService.list(eventId, staffId);
    }

    /**
     * {@code GET /checkins/{id}}.
     *
     * @param id check-in id
     * @return the check-in; 404 when unknown
     */
    @GetMapping("/checkins/{id}")
    @PreAuthorize(Policies.CHECKINS_READ)
    public CheckInResponse get(@PathVariable String id) {
        return checkInService.get(id);
    }

    /**
     * {@code POST /checkins}: always 200 with {@code {ok, reason?, ticket?, checkIn?}} for a well-formed body.
     *
     * @param request scan
     * @param user caller (actor; staff id for staff)
     * @return scan result
     */
    @PostMapping("/checkins")
    @PreAuthorize(Policies.CHECKIN_MANAGE)
    public CheckInResultResponse checkIn(@Valid @RequestBody CheckInRequest request, CurrentUser user) {
        return checkInService.checkIn(request, Scope.staffId(user, request.staffId()), user.id());
    }
}
