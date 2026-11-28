package vn.nhom10.smartevent.program;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Room}. */
public interface RoomRepository extends JpaRepository<Room, String> {

    /** Columns of a room list row. */
    interface RoomRow {
        String getId();

        String getEventId();

        String getName();

        int getCapacity();
    }

    /**
     * Lists rooms, optionally of one event.
     *
     * @param eventId event filter or {@code null} for all
     * @return rows ordered by name, then id
     */
    @Query("""
            select r.id as id, r.eventId as eventId, r.name as name, r.capacity as capacity
            from Room r
            where (:eventId is null or r.eventId = :eventId)
            order by r.name, r.id
            """)
    List<RoomRow> findRows(@Param("eventId") String eventId);

    /**
     * Whether a room exists and belongs to an event.
     *
     * @param id room id
     * @param eventId event id
     * @return true when room {@code id} is in event {@code eventId}
     */
    boolean existsByIdAndEventId(String id, String eventId);
}
