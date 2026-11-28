package vn.nhom10.smartevent.event;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link PlanTask}. */
public interface PlanTaskRepository extends JpaRepository<PlanTask, String> {

    /** Columns of a task list row. */
    interface PlanTaskRow extends PlanTaskFields {}

    /**
     * Lists tasks with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId event filter
     * @param assigneeStaffId assignee filter
     * @param status status filter
     * @return rows ordered by due date, then id
     */
    @Query("""
            select t.id as id, t.eventId as eventId, t.title as title, t.assigneeStaffId as assigneeStaffId,
                   t.status as status, t.startAt as startAt, t.dueAt as dueAt, t.priority as priority
            from PlanTask t
            where (:eventId is null or t.eventId = :eventId)
              and (:assigneeStaffId is null or t.assigneeStaffId = :assigneeStaffId)
              and (:status is null or t.status = :status)
            order by t.dueAt, t.id
            """)
    List<PlanTaskRow> findRows(
            @Param("eventId") String eventId,
            @Param("assigneeStaffId") String assigneeStaffId,
            @Param("status") TaskStatus status);
}
