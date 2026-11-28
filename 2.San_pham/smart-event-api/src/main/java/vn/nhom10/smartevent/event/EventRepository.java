package vn.nhom10.smartevent.event;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Event}. */
public interface EventRepository extends JpaRepository<Event, String> {

    /** Columns of an event list row. */
    interface EventRow extends EventFields {}

    /**
     * Lists all events by start time.
     *
     * @return rows ordered by start, then id
     */
    List<EventRow> findAllByOrderByStartAtAscIdAsc();

    /**
     * Lists events with a status.
     *
     * @param status status filter
     * @return rows ordered by start, then id
     */
    List<EventRow> findByStatusOrderByStartAtAscIdAsc(EventStatus status);

    /**
     * Slugs equal to {@code base} or of the form {@code base-...}: the only candidates a new slug derived from
     * {@code base} can collide with (one query, instead of probing suffixes one by one).
     *
     * @param base slug without numeric suffix ({@code [a-z0-9-]} only, so it holds no LIKE wildcard)
     * @return matching slugs
     */
    @Query("select e.slug from Event e where e.slug = :base or e.slug like concat(:base, '-%')")
    List<String> findSlugsWithBase(@Param("base") String base);
}
