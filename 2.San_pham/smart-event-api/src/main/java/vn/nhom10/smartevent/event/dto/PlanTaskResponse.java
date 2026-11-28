package vn.nhom10.smartevent.event.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;
import vn.nhom10.smartevent.event.Priority;
import vn.nhom10.smartevent.event.TaskStatus;

/**
 * FE {@code PlanTask} ({@code src/domain/event.ts}); {@code assigneeStaffId} is omitted when unassigned.
 *
 * @param id task id
 * @param eventId owning event
 * @param title title
 * @param assigneeStaffId assigned staff id or null
 * @param status kanban status (lower-case code)
 * @param startAt planned start
 * @param dueAt due date
 * @param priority priority (lower-case code)
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PlanTaskResponse(
        String id,
        String eventId,
        String title,
        String assigneeStaffId,
        TaskStatus status,
        Instant startAt,
        Instant dueAt,
        Priority priority) {}
