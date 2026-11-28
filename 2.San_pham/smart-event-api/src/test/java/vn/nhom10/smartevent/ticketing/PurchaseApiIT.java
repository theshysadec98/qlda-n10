package vn.nhom10.smartevent.ticketing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static vn.nhom10.smartevent.support.ApiTestClient.assertIsoDate;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.support.ApiIntegrationTest;
import vn.nhom10.smartevent.support.FixedClockConfig;

/**
 * {@code POST /orders/purchase}: FE {@code api.orders.purchase} over HTTP. Only one test buys successfully on e1
 * (TECH20); failure tests use other events or their own ticket types, so no test depends on another's writes.
 */
class PurchaseApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String ATTENDEE = "u-attendee";
    private static final String PURCHASE = "/orders/purchase";
    private static final Instant NOW = FixedClockConfig.NOW;

    @Autowired
    private JdbcTemplate jdbc;

    private static Map<String, Object> body(String eventId, String attendeeId, String typeId, Object qty, String code) {
        final Map<String, Object> item = new LinkedHashMap<>();
        item.put("ticketTypeId", typeId);
        item.put("qty", qty);
        final Map<String, Object> body = new LinkedHashMap<>();
        body.put("eventId", eventId);
        body.put("attendeeId", attendeeId);
        body.put("items", List.of(item));
        if (code != null) {
            body.put("discountCode", code);
        }
        return body;
    }

    private void insertType(String id, String eventId, int quota, int sold, Instant start, Instant end) {
        jdbc.update(
                "insert into ticket_type (id, event_id, name, price, quota, sold, sales_start, sales_end)"
                        + " values (?, ?, 'Fixture', 100000, ?, ?, ?, ?)",
                id,
                eventId,
                quota,
                sold,
                Timestamp.from(start),
                Timestamp.from(end));
    }

    private int sold(String typeId) {
        return jdbc.queryForObject("select sold from ticket_type where id = ?", Integer.class, typeId);
    }

    private int orderCount(String attendeeId) {
        return jdbc.queryForObject(
                "select count(*) from purchase_order where attendee_id = ?", Integer.class, attendeeId);
    }

    @Test
    void purchase_attendeeWithTech20_discountsIssuesNextCodesAndRecordsIncome() {
        // Given / Arrange
        final int soldBefore = sold("tt-e1-std");
        final int usedBefore =
                jdbc.queryForObject("select used from discount_code where id = 'dc-e1-1'", Integer.class);
        final Map<String, Object> request = body("e1", "att-demo", "tt-e1-std", 2, " tech20 ");

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ATTENDEE, HttpMethod.POST, PURCHASE, request);

        // Then / Assert
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        final JsonNode order = response.getBody().get("order");
        final String orderId = order.get("id").asText();
        assertEquals(2_384_000L, order.get("total").asLong());
        assertEquals("TECH20", order.get("discountCode").asText());
        assertEquals("paid", order.get("status").asText());
        assertEquals(1_490_000L, order.get("items").get(0).get("unitPrice").asLong());
        assertIsoDate(order.get("createdAt"));
        assertNoNullFields(order);
        final List<String> codes = new ArrayList<>();
        response.getBody().get("tickets").forEach(t -> {
            codes.add(t.get("code").asText());
            assertEquals(orderId, t.get("orderId").asText());
            assertEquals("valid", t.get("status").asText());
            assertFalse(t.has("nfcUid"));
        });
        assertEquals(List.of("VTS-0300", "VTS-0301"), codes);
        assertEquals(soldBefore + 2, sold("tt-e1-std"));
        assertEquals(
                usedBefore + 1,
                jdbc.queryForObject("select used from discount_code where id = 'dc-e1-1'", Integer.class));
        assertEquals(
                2_384_000L,
                jdbc.queryForObject(
                        "select amount from income where event_id = 'e1' and source = 'ticket' and note = ?",
                        Long.class,
                        "Đơn " + orderId));
        assertEquals(
                1,
                jdbc.queryForObject(
                        "select count(*) from audit_log where user_id = ? and action = 'Mua vé' and target = ?",
                        Integer.class,
                        ATTENDEE,
                        "att-demo"));
    }

    @Test
    void purchase_attendeeForSomeoneElse_returns403() {
        // Given / Arrange
        final int ordersBefore = orderCount("att-e2-001");
        final Map<String, Object> request = body("e2", "att-e2-001", "tt-e2-std", 1, null);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ATTENDEE, HttpMethod.POST, PURCHASE, request);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertEquals(ordersBefore, orderCount("att-e2-001"));
    }

    @Test
    void purchase_closedSales_returns409() {
        // Given / Arrange
        final Map<String, Object> request = body("e3", "att-e3-001", "tt-e3-ga", 1, null);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, PURCHASE, request);

        // Then / Assert
        assertProblem(response, HttpStatus.CONFLICT, "Đã đóng bán");
    }

    @Test
    void purchase_salesNotStarted_returns409() {
        // Given / Arrange
        insertType("tt-it-future", "e2", 10, 0, NOW.plus(Duration.ofDays(1)), NOW.plus(Duration.ofDays(2)));
        final Map<String, Object> request = body("e2", "att-e2-002", "tt-it-future", 1, null);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, PURCHASE, request);

        // Then / Assert
        assertProblem(response, HttpStatus.CONFLICT, "Chưa mở bán");
        assertEquals(0, sold("tt-it-future"));
    }

    @Test
    void purchase_quotaReached_returns409AndSoldStaysAtQuota() {
        // Given / Arrange
        insertType("tt-it-full", "e2", 5, 5, NOW.minus(Duration.ofDays(1)), NOW.plus(Duration.ofDays(1)));
        final Map<String, Object> request = body("e2", "att-e2-003", "tt-it-full", 1, null);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, PURCHASE, request);

        // Then / Assert
        assertProblem(response, HttpStatus.CONFLICT, "Hết vé");
        assertEquals(5, sold("tt-it-full"));
    }

    @Test
    void purchase_unknownDiscountCode_returns400AndChangesNothing() {
        // Given / Arrange
        final int soldBefore = sold("tt-e2-vip");
        final int ordersBefore = orderCount("att-e2-004");
        final Map<String, Object> request = body("e2", "att-e2-004", "tt-e2-vip", 1, "NOPE");

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, PURCHASE, request);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Mã giảm giá không hợp lệ");
        assertEquals(soldBefore, sold("tt-e2-vip"));
        assertEquals(ordersBefore, orderCount("att-e2-004"));
    }

    @Test
    void purchase_zeroQuantity_returns400() {
        // Given / Arrange
        final Map<String, Object> request = body("e2", "att-e2-005", "tt-e2-std", 0, null);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, PURCHASE, request);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Số lượng vé không hợp lệ");
    }

    @Test
    void purchase_ticketTypeOfAnotherEvent_returns404() {
        // Given / Arrange
        final Map<String, Object> request = body("e2", "att-e2-005", "tt-e1-std", 1, null);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, PURCHASE, request);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy loại vé");
    }

    @Test
    void purchase_staff_isForbidden() {
        // Given / Arrange
        final Map<String, Object> request = body("e2", "att-e2-005", "tt-e2-std", 1, null);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send("u-staff", HttpMethod.POST, PURCHASE, request);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }
}
