package vn.nhom10.smartevent.ticketing;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link TicketType}. */
public interface TicketTypeRepository extends JpaRepository<TicketType, String> {

    /** Columns of a ticket-type list row. */
    interface TicketTypeRow extends TicketTypeFields {}

    /**
     * Lists ticket types, optionally of one event.
     *
     * @param eventId event filter or {@code null} for all
     * @return rows ordered by price, then id
     */
    @Query("""
            select t.id as id, t.eventId as eventId, t.name as name, t.price as price, t.quota as quota,
                   t.sold as sold, t.salesStart as salesStart, t.salesEnd as salesEnd
            from TicketType t
            where (:eventId is null or t.eventId = :eventId)
            order by t.price, t.id
            """)
    List<TicketTypeRow> findRows(@Param("eventId") String eventId);

    /**
     * Loads and row-locks one ticket type (SELECT ... FOR UPDATE); call inside a transaction.
     *
     * @param id ticket type id
     * @return the locked entity, if present
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from TicketType t where t.id = :id")
    Optional<TicketType> findForUpdateById(@Param("id") String id);

    /**
     * Loads and row-locks many ticket types in id order, so concurrent purchases lock in the same
     * order and cannot deadlock; call inside a transaction.
     *
     * @param ids ticket type ids
     * @return the locked entities ordered by id
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from TicketType t where t.id in :ids order by t.id")
    List<TicketType> findAllForUpdateByIdIn(@Param("ids") Collection<String> ids);
}
