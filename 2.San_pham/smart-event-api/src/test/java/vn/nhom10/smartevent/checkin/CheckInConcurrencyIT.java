package vn.nhom10.smartevent.checkin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.support.ApiIntegrationTest;

/**
 * Review Focus #3: two gates scan the same ticket at the same time (real HTTP, one transaction each, released
 * together by a latch). The {@code PESSIMISTIC_WRITE} lock on the ticket row must serialize them: exactly one
 * {@code ok: true}, the other {@code already_used}, one check-in row, ticket {@code used}. Several tickets race at
 * once so that at least one pair really overlaps.
 */
class CheckInConcurrencyIT extends ApiIntegrationTest {

    private static final String STAFF = "u-staff";
    private static final String ORGANIZER = "u-organizer";
    private static final int EXTRA_TICKETS = 4;
    private static final long WAIT_SECONDS = 30;

    @Autowired
    private JdbcTemplate jdbc;

    private ExecutorService executor;

    @BeforeEach
    void setUp() {
        executor = Executors.newFixedThreadPool(2 * (EXTRA_TICKETS + 1));
    }

    @AfterEach
    void tearDown() throws InterruptedException {
        executor.shutdown();
        assertTrue(executor.awaitTermination(WAIT_SECONDS, TimeUnit.SECONDS));
    }

    private static Map<String, Object> body(String code, String gate) {
        return Map.of("code", code, "eventId", "e1", "method", "qr", "gate", gate, "staffId", "st-e1-02");
    }

    @Test
    void checkIn_twoGatesScanTheSameTicketsAtOnce_exactlyOneOkPerTicketAndTheOtherAlreadyUsed() throws Exception {
        // Given / Arrange
        final List<String> codes = new ArrayList<>(List.of("VTS-DEMO-01"));
        codes.addAll(jdbc.queryForList(
                "select code from ticket where event_id = 'e1' and status = 'valid' and code <> 'VTS-DEMO-01'"
                        + " order by code limit ?",
                String.class,
                EXTRA_TICKETS));
        api.token(STAFF);
        api.token(ORGANIZER);
        final CountDownLatch start = new CountDownLatch(1);
        final List<Future<ResponseEntity<JsonNode>>> gateA = new ArrayList<>();
        final List<Future<ResponseEntity<JsonNode>>> gateB = new ArrayList<>();

        // When / Act
        for (String code : codes) {
            gateA.add(executor.submit(() -> {
                start.await();
                return api.send(STAFF, HttpMethod.POST, "/checkins", body(code, "Cổng A"));
            }));
            gateB.add(executor.submit(() -> {
                start.await();
                return api.send(ORGANIZER, HttpMethod.POST, "/checkins", body(code, "Cổng B"));
            }));
        }
        start.countDown();

        // Then / Assert
        for (int i = 0; i < codes.size(); i++) {
            final String code = codes.get(i);
            final ResponseEntity<JsonNode> a = gateA.get(i).get(WAIT_SECONDS, TimeUnit.SECONDS);
            final ResponseEntity<JsonNode> b = gateB.get(i).get(WAIT_SECONDS, TimeUnit.SECONDS);
            assertEquals(HttpStatus.OK, a.getStatusCode(), code + ": " + a.getBody());
            assertEquals(HttpStatus.OK, b.getStatusCode(), code + ": " + b.getBody());
            final List<JsonNode> results = List.of(a.getBody(), b.getBody());
            assertEquals(
                    1, results.stream().filter(r -> r.get("ok").asBoolean()).count(), code + ": " + results);
            assertEquals(
                    1,
                    results.stream()
                            .filter(r -> "already_used".equals(r.path("reason").asText()))
                            .count(),
                    code + ": " + results);
            assertEquals(
                    1,
                    jdbc.queryForObject(
                            "select count(*) from check_in c join ticket t on t.id = c.ticket_id where t.code = ?",
                            Integer.class,
                            code));
            assertEquals("used", jdbc.queryForObject("select status from ticket where code = ?", String.class, code));
            assertEquals(
                    1,
                    jdbc.queryForObject(
                            "select count(*) from audit_log where action = 'Check-in vé' and target = ?",
                            Integer.class,
                            code));
        }
    }
}
