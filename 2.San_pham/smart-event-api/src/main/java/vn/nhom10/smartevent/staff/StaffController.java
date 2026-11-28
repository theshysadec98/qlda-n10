package vn.nhom10.smartevent.staff;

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
import vn.nhom10.smartevent.admin.dto.AuditLogResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.common.security.Scope;
import vn.nhom10.smartevent.staff.dto.IncidentRequest;
import vn.nhom10.smartevent.staff.dto.ShiftRequest;
import vn.nhom10.smartevent.staff.dto.ShiftResponse;
import vn.nhom10.smartevent.staff.dto.StaffResponse;

/**
 * {@code /staff}, {@code /shifts}, {@code /incidents}. Staff users only see their own shifts (the {@code staffId}
 * filter is replaced by the caller's linked staff id).
 */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class StaffController {

    private final StaffService staffService;
    private final IncidentService incidentService;

    /**
     * Creates the controller.
     *
     * @param staffService staff and shifts
     * @param incidentService incident reports
     */
    public StaffController(StaffService staffService, IncidentService incidentService) {
        this.staffService = staffService;
        this.incidentService = incidentService;
    }

    /**
     * {@code GET /staff?eventId=}.
     *
     * @param eventId optional event filter
     * @return staff members
     */
    @GetMapping("/staff")
    @PreAuthorize(Policies.STAFF_VIEW)
    public List<StaffResponse> list(@RequestParam(required = false) String eventId) {
        return staffService.list(eventId);
    }

    /**
     * {@code GET /staff/{id}}.
     *
     * @param id staff id
     * @return the staff member; 404 when unknown
     */
    @GetMapping("/staff/{id}")
    @PreAuthorize(Policies.STAFF_VIEW)
    public StaffResponse get(@PathVariable String id) {
        return staffService.get(id);
    }

    /**
     * {@code GET /shifts?staffId=&zoneId=}.
     *
     * @param staffId optional staff filter (ignored for staff: always their own)
     * @param zoneId optional zone filter
     * @param user caller
     * @return shifts ordered by start
     */
    @GetMapping("/shifts")
    @PreAuthorize(Policies.STAFF_VIEW)
    public List<ShiftResponse> shifts(
            @RequestParam(required = false) String staffId,
            @RequestParam(required = false) String zoneId,
            CurrentUser user) {
        return staffService.shifts(Scope.staffId(user, staffId), zoneId);
    }

    /**
     * {@code POST /shifts} (organizer).
     *
     * @param request shift to create
     * @param user caller (actor)
     * @return the created shift (201)
     */
    @PostMapping("/shifts")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Policies.STAFF_MANAGE)
    public ShiftResponse assignShift(@Valid @RequestBody ShiftRequest request, CurrentUser user) {
        return staffService.assignShift(request, user.id());
    }

    /**
     * {@code POST /incidents} (staff, organizer).
     *
     * @param request incident
     * @param user caller (reporter)
     * @return the {@code incident.report} audit entry (201)
     */
    @PostMapping("/incidents")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Policies.STAFF_VIEW)
    public AuditLogResponse reportIncident(@Valid @RequestBody IncidentRequest request, CurrentUser user) {
        return incidentService.report(request, user.id());
    }
}
