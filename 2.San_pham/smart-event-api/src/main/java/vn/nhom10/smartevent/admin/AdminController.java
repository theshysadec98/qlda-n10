package vn.nhom10.smartevent.admin;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.admin.dto.AuditLogResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.common.security.Role;

/** {@code /users} and {@code /audit-logs}: the admin module (user directory and audit log), admin role only. */
@RestController
@RequestMapping(Constants.API_PREFIX)
@PreAuthorize(Policies.ADMIN_VIEW)
public class AdminController {

    private final UserService userService;
    private final AuditLogQueryService auditService;

    /**
     * Creates the controller.
     *
     * @param userService user directory reads
     * @param auditService audit-log reads
     */
    public AdminController(UserService userService, AuditLogQueryService auditService) {
        this.userService = userService;
        this.auditService = auditService;
    }

    /**
     * {@code GET /users?role=}.
     *
     * @param role optional role filter (lower-case code)
     * @return users ordered by name
     */
    @GetMapping("/users")
    public List<UserDto> users(@RequestParam(required = false) Role role) {
        return userService.list(role);
    }

    /**
     * {@code GET /users/{id}}.
     *
     * @param id user id
     * @return the user; 404 when unknown
     */
    @GetMapping("/users/{id}")
    public UserDto user(@PathVariable String id) {
        return userService.get(id);
    }

    /**
     * {@code GET /audit-logs?userId=&limit=}.
     *
     * @param userId optional acting-user filter
     * @param limit optional maximum number of entries
     * @return entries, newest first
     */
    @GetMapping("/audit-logs")
    public List<AuditLogResponse> auditLogs(
            @RequestParam(required = false) String userId, @RequestParam(required = false) Integer limit) {
        return auditService.list(userId, limit);
    }

    /**
     * {@code GET /audit-logs/{id}}.
     *
     * @param id entry id
     * @return the entry; 404 when unknown
     */
    @GetMapping("/audit-logs/{id}")
    public AuditLogResponse auditLog(@PathVariable String id) {
        return auditService.get(id);
    }
}
