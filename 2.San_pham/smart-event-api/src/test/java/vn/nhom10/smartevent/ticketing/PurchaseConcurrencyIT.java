package vn.nhom10.smartevent.ticketing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import java.sql.Timestamp;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.support.ApiIntegrationTest;
import vn.nhom10.smartevent.support.FixedClockConfig;

/**
 * Review Focus #2: buyers race over real HTTP requests (one transaction each, released together by a latch).
 * The {@code PESSIMISTIC_WRITE} lock on the ticket type must let exactly one buyer take the last ticket, and the
 * ticket-code lock must keep codes unique when different ticket types of one event sell at the same time.
 */
class PurchaseConcurrencyIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String LAST_TYPE = "tt-it-last";
    private static final int QUOTA = 50;
    private static final long WAIT_SECONDS = 30;
    private static final Pattern TICKET_CODE = Pattern.compile("^VTS-\\d{4}$");

    @Autowired
    private JdbcTemplate jdbc;

    private ExecutorService executor;

    @BeforeEach
    void setUp() {
        executor = Executors.newFixedThreadPool(2);
    }

    @AfterEach
    void tearDown() throws InterruptedException {
        executor.shutdown();
        assertTrue(executor.awaitTermination(WAIT_SECONDS, TimeUnit.SECONDS));
    }

    private static Map<String, Object> body(String attendeeId, String typeId) {
        final Map<String, Object> body = new LinkedHashMap<>();
        body.put("eventId", "e1");
        body.put("attendeeId", attendeeId);
        body.put("items", List.of(Map.of("ticketTypeId", typeId, "qty", 1)));
        return body;
    }

    /** Sends every body from its own thread, all released at once; returns the responses in body order. */
    private List<ResponseEntity<JsonNode>> race(List<Map<String, Object>> bodies) throws Exception {
        api.token(ORGANIZER);
        final CountDownLatch start = new CountDownLatch(1);
        final List<Future<ResponseEntity<JsonNode>>> futures = new ArrayList<>();
        for (Map<String, Object> body : bodies) {
            futures.add(executor.submit(() -> {
                start.await();
                return api.send(ORGANIZER, HttpMethod.POST, "/orders/purchase", body);
            }));
        }
        start.countDown();
        final List<ResponseEntity<JsonNode>> responses = new ArrayList<>();
        for (Future<ResponseEntity<JsonNode>> future : futures) {
            responses.add(future.get(WAIT_SECONDS, TimeUnit.SECONDS));
        }
        return responses;
    }

    @Test
    void purchase_twoBuyersForTheLastTicket_exactlyOneSucceedsAndTheOtherGetsSoldOut() throws Exception {
        // Given / Arrange
        jdbc.update(
                "insert into ticket_type (id, event_id, name, price, quota, sold, sales_start, sales_end)"
                        + " values (?, 'e1', 'Last one', 500000, ?, ?, ?, ?)",
                LAST_TYPE,
                QUOTA,
                QUOTA - 1,
                Timestamp.from(FixedClockConfig.NOW.minus(Duration.ofDays(1))),
                Timestamp.from(FixedClockConfig.NOW.plus(Duration.ofDays(1))));
        final List<Map<String, Object>> bodies = List.of(body("att-e1-010", LAST_TYPE), body("att-e1-011", LAST_TYPE));

        // When / Act
        final List<ResponseEntity<JsonNode>> responses = race(bodies);

        // Then / Assert
        final List<ResponseEntity<JsonNode>> created = responses.stream()
                .filter(r -> r.getStatusCode() == HttpStatus.CREATED)
                .toList();
        final List<ResponseEntity<JsonNode>> conflicts = responses.stream()
                .filter(r -> r.getStatusCode() == HttpStatus.CONFLICT)
                .toList();
        assertEquals(1, created.size(), "exactly one purchase succeeds");
        assertEquals(1, conflicts.size(), "the other one is rejected");
        assertEquals("Hết vé", conflicts.get(0).getBody().get("detail").asText());
        assertEquals(QUOTA, jdbc.queryForObject("select sold from ticket_type where id = ?", Integer.class, LAST_TYPE));
        assertEquals(
                1,
                jdbc.queryForObject(
                        "select count(*) from order_item where ticket_type_id = ?", Integer.class, LAST_TYPE));
        assertEquals(
                1,
                jdbc.queryForObject("select count(*) from ticket where ticket_type_id = ?", Integer.class, LAST_TYPE));
    }

    @Test
    void purchase_twoBuyersForTheLastDiscountUse_exactlyOneGetsItAndTheOtherIsRejected() throws Exception {
        // Given / Arrange
        jdbc.update("insert into discount_code (id, event_id, code, percent, usage_limit, used)"
                + " values ('dc-it-last', 'e1', 'LASTUSE', 10, 5, 4)");
        final Map<String, Object> first = body("att-e1-030", "tt-e1-std");
        final Map<String, Object> second = body("att-e1-031", "tt-e1-vip");
        first.put("discountCode", "lastuse");
        second.put("discountCode", "LASTUSE");

        // When / Act
        final List<ResponseEntity<JsonNode>> responses = race(List.of(first, second));

        // Then / Assert
        final List<HttpStatusCode> statuses =
                responses.stream().map(ResponseEntity::getStatusCode).toList();
        assertEquals(1, statuses.stream().filter(s -> s == HttpStatus.CREATED).count(), statuses.toString());
        final ResponseEntity<JsonNode> rejected = responses.stream()
                .filter(r -> r.getStatusCode() == HttpStatus.CONFLICT)
                .findFirst()
                .orElseThrow();
        assertEquals(
                "Mã giảm giá đã hết lượt sử dụng",
                rejected.getBody().get("detail").asText());
        assertEquals(5, jdbc.queryForObject("select used from discount_code where id = 'dc-it-last'", Integer.class));
        assertEquals(
                1,
                jdbc.queryForObject(
                        "select count(*) from purchase_order where discount_code = 'LASTUSE'", Integer.class));
    }

    @Test
    void purchase_twoBuyersOfDifferentTypesOfOneEvent_bothSucceedWithDistinctCodes() throws Exception {
        // Given / Arrange
        final List<Map<String, Object>> bodies =
                List.of(body("att-e1-020", "tt-e1-early"), body("att-e1-021", "tt-e1-workshop"));

        // When / Act
        final List<ResponseEntity<JsonNode>> responses = race(bodies);

        // Then / Assert
        final List<String> codes = new ArrayList<>();
        responses.forEach(r -> {
            assertEquals(HttpStatus.CREATED, r.getStatusCode(), String.valueOf(r.getBody()));
            codes.add(r.getBody().get("tickets").get(0).get("code").asText());
        });
        assertEquals(2, codes.stream().distinct().count(), codes.toString());
        assertTrue(codes.stream().allMatch(code -> TICKET_CODE.matcher(code).matches()), codes.toString());
    }
}
