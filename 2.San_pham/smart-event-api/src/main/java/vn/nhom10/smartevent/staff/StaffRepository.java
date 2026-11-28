package vn.nhom10.smartevent.staff;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Staff}. */
public interface StaffRepository extends JpaRepository<Staff, String> {

    /** Columns of a Staff list row. */
    interface StaffRow extends StaffFields {}

    /**
     * Lists rows with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId eventId filter
     * @param position position filter
     * @return rows ordered by s.fullName, s.id
     */
    @Query("""
            select s.id as id, s.eventId as eventId, s.fullName as fullName, s.phone as phone, s.position as position, s.volunteer as volunteer
            from Staff s
            where (:eventId is null or s.eventId = :eventId)
            and (:position is null or s.position = :position)
            order by s.fullName, s.id
            """)
    List<StaffRow> findRows(@Param("eventId") String eventId, @Param("position") StaffPosition position);
}
