package vn.nhom10.smartevent.ticketing;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Ticket}. */
public interface TicketRepository extends JpaRepository<Ticket, String> {

    /** Columns of a ticket list row. */
    interface TicketRow extends TicketFields {}

    /**
     * Lists tickets with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId event filter
     * @param attendeeId attendee filter
     * @param status status filter
     * @return rows ordered by code
     */
    @Query("""
            select t.id as id, t.code as code, t.eventId as eventId, t.ticketTypeId as ticketTypeId,
                   t.attendeeId as attendeeId, t.orderId as orderId, t.status as status, t.nfcUid as nfcUid
            from Ticket t
            where (:eventId is null or t.eventId = :eventId)
              and (:attendeeId is null or t.attendeeId = :attendeeId)
              and (:status is null or t.status = :status)
            order by t.code
            """)
    List<TicketRow> findRows(
            @Param("eventId") String eventId,
            @Param("attendeeId") String attendeeId,
            @Param("status") TicketStatus status);

    /**
     * Finds a ticket by its unique code.
     *
     * @param code ticket code
     * @return the ticket, if any
     */
    Optional<Ticket> findByCode(String code);

    /**
     * Loads and row-locks a ticket by code, ignoring case (FE {@code validateCheckIn} matching), so two scans of the
     * same ticket serialize: the second waits for the first to commit and then sees {@code used}. Backed by the
     * unique index {@code uq_ticket_lower_code}, so at most one row matches.
     *
     * @param code trimmed ticket code in any case
     * @return the locked ticket, if any
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Ticket t where lower(t.code) = lower(:code)")
    Optional<Ticket> findForUpdateByCodeIgnoreCase(@Param("code") String code);

    /**
     * Loads and row-locks a ticket by NFC uid.
     *
     * @param nfcUid NFC uid
     * @return the locked ticket, if any
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Ticket t where t.nfcUid = :nfcUid")
    Optional<Ticket> findForUpdateByNfcUid(@Param("nfcUid") String nfcUid);

    /**
     * Code prefix of an event: the part before {@code -NNNN} of its first matching code (by code order), as the
     * FE mock {@code codePrefix} derives it from the event's existing tickets.
     *
     * @param eventId event id
     * @return the prefix, empty when the event has no {@code <prefix>-NNNN} code yet
     */
    @Query(value = """
                    select substring(t.code from '^(.+)-[0-9]{4}$') from ticket t
                    where t.event_id = :eventId and t.code ~ '^.+-[0-9]{4}$'
                    order by t.code
                    limit 1
                    """, nativeQuery = true)
    Optional<String> findCodePrefix(@Param("eventId") String eventId);

    /**
     * Highest sequence among codes {@code <prefix>-NNNN} of every event (FE mock {@code nextSequence}). The prefix
     * is compared as plain text (no LIKE/regex built from data).
     *
     * @param prefix code prefix, e.g. {@code VTS}
     * @return the highest 4-digit sequence, 0 when none
     */
    @Query(value = """
                    select coalesce(max(cast(right(t.code, 4) as integer)), 0) from ticket t
                    where left(t.code, length(:prefix) + 1) = concat(:prefix, '-')
                      and length(t.code) = length(:prefix) + 5
                      and right(t.code, 4) ~ '^[0-9]{4}$'
                    """, nativeQuery = true)
    int findMaxCodeSequence(@Param("prefix") String prefix);

    /**
     * Takes a transaction-scoped PostgreSQL advisory lock on {@code key} (released at commit/rollback), so two
     * purchases allocating codes with the same prefix serialize even when they lock different ticket types.
     *
     * <p>The key is hashed with {@code hashtextextended} (64-bit, the full width of the advisory lock key space), so
     * distinct prefixes practically never share a lock.
     *
     * @param key lock name, e.g. {@code ticket-code:VTS}
     * @return always 1
     */
    @Query(value = "select 1 from (select pg_advisory_xact_lock(hashtextextended(:key, 0))) as l", nativeQuery = true)
    int lockCodeSequence(@Param("key") String key);

    /**
     * Counts the tickets of an event whose status differs from {@code status}.
     *
     * @param eventId event id
     * @param status status to exclude (e.g. cancelled)
     * @return number of tickets
     */
    long countByEventIdAndStatusNot(String eventId, TicketStatus status);
}
