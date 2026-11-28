package vn.nhom10.smartevent.event;

import java.util.List;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.event.dto.PlanTaskMapper;
import vn.nhom10.smartevent.event.dto.PlanTaskResponse;

/** Planning tasks: listing, lookup and kanban status changes (FE {@code api.tasks}). */
@Service
@Transactional(readOnly = true)
public class TaskService {

    private final PlanTaskRepository tasks;
    private final AuditService audit;

    /**
     * Creates the service.
     *
     * @param tasks task repository
     * @param audit audit trail
     */
    public TaskService(PlanTaskRepository tasks, AuditService audit) {
        this.tasks = tasks;
        this.audit = audit;
    }

    /**
     * Lists tasks; each {@code null} filter is ignored.
     *
     * @param eventId event filter
     * @param assigneeStaffId assignee filter
     * @param status status filter
     * @return tasks ordered by due date, then id
     */
    public List<PlanTaskResponse> list(
            @Nullable String eventId, @Nullable String assigneeStaffId, @Nullable TaskStatus status) {
        return tasks.findRows(eventId, assigneeStaffId, status).stream()
                .map(PlanTaskMapper::toResponse)
                .toList();
    }

    /**
     * Returns one task.
     *
     * @param id task id
     * @return the task
     * @throws ApiException 404 {@code "Không tìm thấy công việc"}
     */
    public PlanTaskResponse get(String id) {
        return tasks.findById(id).map(PlanTaskMapper::toResponse).orElseThrow(TaskService::notFound);
    }

    /**
     * Moves a task to another kanban column (any status to any status, like the FE board).
     *
     * @param id task id
     * @param status new status
     * @param actorId acting user, recorded in the audit log
     * @return the updated task
     * @throws ApiException 404 {@code "Không tìm thấy công việc"} (nothing audited)
     */
    @Transactional
    public PlanTaskResponse updateStatus(String id, TaskStatus status, String actorId) {
        final PlanTask task = tasks.findById(id).orElseThrow(TaskService::notFound);
        task.setStatus(status);
        audit.record(actorId, AuditActions.TASK_STATUS, id);
        return PlanTaskMapper.toResponse(task);
    }

    private static ApiException notFound() {
        return ApiException.notFound(Constants.Labels.TASK);
    }
}
