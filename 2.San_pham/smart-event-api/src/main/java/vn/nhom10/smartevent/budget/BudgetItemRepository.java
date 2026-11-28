package vn.nhom10.smartevent.budget;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link BudgetItem}. */
public interface BudgetItemRepository extends JpaRepository<BudgetItem, String> {

    /** Columns of a BudgetItem list row. */
    interface BudgetItemRow extends BudgetItemFields {}

    /**
     * Lists rows with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId eventId filter
     * @return rows ordered by bi.category, bi.name, bi.id
     */
    @Query("""
            select bi.id as id, bi.eventId as eventId, bi.category as category, bi.name as name, bi.planned as planned, bi.actual as actual
            from BudgetItem bi
            where (:eventId is null or bi.eventId = :eventId)
            order by bi.category, bi.name, bi.id
            """)
    List<BudgetItemRow> findRows(@Param("eventId") String eventId);
}
