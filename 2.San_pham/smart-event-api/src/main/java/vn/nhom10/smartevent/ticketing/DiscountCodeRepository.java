package vn.nhom10.smartevent.ticketing;

import jakarta.persistence.LockModeType;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link DiscountCode}. */
public interface DiscountCodeRepository extends JpaRepository<DiscountCode, String> {

    /** Columns of a discount-code list row. */
    interface DiscountCodeRow extends DiscountCodeFields {}

    /**
     * Lists discount codes, optionally of one event.
     *
     * @param eventId event filter or {@code null} for all
     * @return rows ordered by code, then id
     */
    @Query("""
            select d.id as id, d.eventId as eventId, d.code as code, d.percent as percent,
                   d.usageLimit as usageLimit, d.used as used
            from DiscountCode d
            where (:eventId is null or d.eventId = :eventId)
            order by d.code, d.id
            """)
    List<DiscountCodeRow> findRows(@Param("eventId") String eventId);

    /**
     * Loads and row-locks the codes of an event whose lower-cased text equals {@code lowerCode} (what a buyer
     * typed, trimmed and lower-cased), in id order, so {@code used} can be checked and incremented safely.
     *
     * @param eventId event id
     * @param lowerCode trimmed, lower-cased code typed by the buyer
     * @return locked matches (normally zero or one)
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from DiscountCode d where d.eventId = :eventId and lower(d.code) = :lowerCode order by d.id")
    List<DiscountCode> findAllForUpdateByEventIdAndLowerCode(
            @Param("eventId") String eventId, @Param("lowerCode") String lowerCode);
}
