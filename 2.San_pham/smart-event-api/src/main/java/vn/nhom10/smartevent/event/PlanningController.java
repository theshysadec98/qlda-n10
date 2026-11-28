package vn.nhom10.smartevent.event;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.event.dto.MilestoneResponse;
import vn.nhom10.smartevent.event.dto.PlanTaskResponse;
import vn.nhom10.smartevent.event.dto.TaskStatusRequest;

/** {@code /milestones} and {@code /tasks}: event planning, part of the {@code events} module. */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class PlanningController {

    private final MilestoneService milestoneService;
    private final TaskService taskService;

    /**
     * Creates the controller.
     *
     * @param milestoneService milestone service
     * @param taskService task service
     */
    public PlanningController(MilestoneService milestoneService, TaskService taskService) {
        this.milestoneService = milestoneService;
        this.taskService = taskService;
    }

    /**
     * {@code GET /milestones?eventId=}.
     *
     * @param eventId optional event filter
     * @return milestones ordered by due date
     */
    @GetMapping("/milestones")
    @PreAuthorize(Policies.EVENTS_VIEW)
    public List<MilestoneResponse> milestones(@RequestParam(required = false) String eventId) {
        return milestoneService.list(eventId);
    }

    /**
     * {@code GET /milestones/{id}}.
     *
     * @param id milestone id
     * @return the milestone; 404 when unknown
     */
    @GetMapping("/milestones/{id}")
    @PreAuthorize(Policies.EVENTS_VIEW)
    public MilestoneResponse milestone(@PathVariable String id) {
        return milestoneService.get(id);
    }

    /**
     * {@code GET /tasks?eventId=&assigneeStaffId=&status=}.
     *
     * @param eventId optional event filter
     * @param assigneeStaffId optional assignee filter
     * @param status optional status code filter
     * @return tasks ordered by due date
     */
    @GetMapping("/tasks")
    @PreAuthorize(Policies.EVENTS_VIEW)
    public List<PlanTaskResponse> tasks(
            @RequestParam(required = false) String eventId,
            @RequestParam(required = false) String assigneeStaffId,
            @RequestParam(required = false) TaskStatus status) {
        return taskService.list(eventId, assigneeStaffId, status);
    }

    /**
     * {@code GET /tasks/{id}}.
     *
     * @param id task id
     * @return the task; 404 when unknown
     */
    @GetMapping("/tasks/{id}")
    @PreAuthorize(Policies.EVENTS_VIEW)
    public PlanTaskResponse task(@PathVariable String id) {
        return taskService.get(id);
    }

    /**
     * {@code PATCH /tasks/{id}/status}.
     *
     * @param id task id
     * @param request {@code {status}}
     * @param user caller (audit actor)
     * @return the updated task; 404 when unknown
     */
    @PatchMapping("/tasks/{id}/status")
    @PreAuthorize(Policies.EVENTS_MANAGE)
    public PlanTaskResponse updateTaskStatus(
            @PathVariable String id, @Valid @RequestBody TaskStatusRequest request, CurrentUser user) {
        return taskService.updateStatus(id, request.status(), user.id());
    }
}
