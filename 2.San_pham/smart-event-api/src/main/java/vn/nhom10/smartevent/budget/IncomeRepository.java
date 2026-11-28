package vn.nhom10.smartevent.budget;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Income}. */
public interface IncomeRepository extends JpaRepository<Income, String> {

    /** Columns of a Income list row. */
    interface IncomeRow extends IncomeFields {}

    /**
     * Lists rows with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId eventId filter
     * @param source source filter
     * @return rows ordered by i.id
     */
    @Query("""
            select i.id as id, i.eventId as eventId, i.source as source, i.amount as amount, i.note as note
            from Income i
            where (:eventId is null or i.eventId = :eventId)
            and (:source is null or i.source = :source)
            order by i.id
            """)
    List<IncomeRow> findRows(@Param("eventId") String eventId, @Param("source") IncomeSource source);
}
