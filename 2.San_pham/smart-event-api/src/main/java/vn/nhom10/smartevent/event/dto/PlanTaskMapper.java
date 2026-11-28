package vn.nhom10.smartevent.event.dto;

import vn.nhom10.smartevent.event.PlanTaskFields;

/** Maps plan tasks (entity or list projection row) to {@link PlanTaskResponse}. */
public final class PlanTaskMapper {

    private PlanTaskMapper() {}

    /**
     * Maps a plan task.
     *
     * @param task entity or projection row
     * @return response
     */
    public static PlanTaskResponse toResponse(PlanTaskFields task) {
        return new PlanTaskResponse(
                task.getId(),
                task.getEventId(),
                task.getTitle(),
                task.getAssigneeStaffId(),
                task.getStatus(),
                task.getStartAt(),
                task.getDueAt(),
                task.getPriority());
    }
}
