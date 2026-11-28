package vn.nhom10.smartevent.event;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Milestone}. */
public interface MilestoneRepository extends JpaRepository<Milestone, String> {

    /** Columns of a milestone list row. */
    interface MilestoneRow extends MilestoneFields {}

    /**
     * Lists milestones, optionally of one event.
     *
     * @param eventId event filter or {@code null} for all
     * @return rows ordered by due date, then id
     */
    @Query("""
            select m.id as id, m.eventId as eventId, m.title as title, m.dueAt as dueAt, m.done as done
            from Milestone m
            where (:eventId is null or m.eventId = :eventId)
            order by m.dueAt, m.id
            """)
    List<MilestoneRow> findRows(@Param("eventId") String eventId);
}
