package vn.nhom10.smartevent.ticketing;

import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNull;

import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Supplier;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import vn.nhom10.smartevent.event.Event;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.event.EventStatus;
import vn.nhom10.smartevent.support.PostgresIntegrationTest;

/** Proves {@code PESSIMISTIC_WRITE} on a ticket type serializes concurrent transactions (real commits, no rollback). */
class TicketTypeLockIT extends PostgresIntegrationTest {

    private static final Instant T0 = Instant.parse("2026-12-01T01:00:00Z");
    private static final long WAIT_SECONDS = 15;

    @Autowired
    private PlatformTransactionManager txManager;

    @Autowired
    private EventRepository events;

    @Autowired
    private TicketTypeRepository ticketTypes;

    @Autowired
    private EntityManager em;

    @Autowired
    private JdbcTemplate jdbc;

    private TransactionTemplate tx;
    private ExecutorService executor;
    private String eventId;
    private String typeId;

    @BeforeEach
    void setUp() {
        tx = new TransactionTemplate(txManager);
        executor = Executors.newSingleThreadExecutor();
        final String p = UUID.randomUUID().toString().substring(0, 8);
        eventId = p + "-e";
        typeId = p + "-tt";
        tx.executeWithoutResult(status -> {
            events.save(new Event(eventId, "Lock " + p, p + "-slug", "Hall", T0, T0, EventStatus.PUBLISHED, 10, null));
            ticketTypes.save(new TicketType(typeId, eventId, "Std", 1000L, 5, 0, T0, T0));
        });
    }

    @AfterEach
    void tearDown() {
        executor.shutdownNow();
        jdbc.update("delete from ticket_type where id = ?", typeId);
        jdbc.update("delete from event where id = ?", eventId);
    }

    @Test
    void findForUpdateById_heldByOtherTransaction_secondLockTimesOutThenSucceedsAfterCommit() throws Exception {
        // Given / Arrange
        final Future<Exception> blockedAttempt;

        // When / Act
        blockedAttempt = holdLockWhile(() -> executor.submit(this::tryLockWithTimeout));
        final Exception whileHeld = blockedAttempt.get(WAIT_SECONDS, TimeUnit.SECONDS);
        final Exception afterRelease = executor.submit(this::tryLockWithTimeout).get(WAIT_SECONDS, TimeUnit.SECONDS);

        // Then / Assert
        assertInstanceOf(PessimisticLockingFailureException.class, whileHeld);
        assertNull(afterRelease);
    }

    @Test
    void findAllForUpdateByIdIn_heldByOtherTransaction_secondLockTimesOut() throws Exception {
        // Given / Arrange
        final Future<Exception> attempt;

        // When / Act
        attempt = holdLockWhile(() -> executor.submit(this::tryLockManyWithTimeout));
        final Exception whileHeld = attempt.get(WAIT_SECONDS, TimeUnit.SECONDS);

        // Then / Assert
        assertInstanceOf(PessimisticLockingFailureException.class, whileHeld);
    }

    /** Transaction A locks the row, runs the competitor via {@code competitor}, and waits for it before committing. */
    private Future<Exception> holdLockWhile(Supplier<Future<Exception>> competitor) throws Exception {
        return tx.execute(status -> {
            ticketTypes.findForUpdateById(typeId).orElseThrow();
            final Future<Exception> future = competitor.get();
            try {
                future.get(WAIT_SECONDS, TimeUnit.SECONDS);
            } catch (ExecutionException | TimeoutException | InterruptedException e) {
                throw new IllegalStateException(e);
            }
            return future;
        });
    }

    private Exception tryLockWithTimeout() {
        return attemptLock(() -> ticketTypes.findForUpdateById(typeId));
    }

    private Exception tryLockManyWithTimeout() {
        return attemptLock(() -> ticketTypes.findAllForUpdateByIdIn(List.of(typeId)));
    }

    /** Runs {@code lock} in a new transaction with a 500 ms lock timeout; returns the failure or null. */
    private Exception attemptLock(Supplier<?> lock) {
        try {
            tx.executeWithoutResult(status -> {
                em.createNativeQuery("set local lock_timeout = '500ms'").executeUpdate();
                lock.get();
            });
            return null;
        } catch (RuntimeException e) {
            return e;
        }
    }
}
