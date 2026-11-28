package vn.nhom10.smartevent.ticketing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static vn.nhom10.smartevent.support.ApiTestClient.assertIsoDate;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import vn.nhom10.smartevent.support.ApiIntegrationTest;

/** Read contract of {@code /tickets}, {@code /ticket-types}, {@code /discount-codes}, {@code /orders} (no writes). */
class TicketingApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String ATTENDEE = "u-attendee";
    private static final String STAFF = "u-staff";
    private static final String VENDOR = "u-vendor";

    private static List<String> texts(JsonNode array, String field) {
        final List<String> values = new ArrayList<>();
        array.forEach(node -> values.add(node.get(field).asText()));
        return values;
    }

    @Test
    void tickets_attendeeAskingForAnotherAttendee_getsOnlyOwnTickets() {
        // Given / Arrange
        final String path = "/tickets?eventId=e1&attendeeId=att-e1-001";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(List.of("VTS-DEMO-01"), texts(response.getBody(), "code"));
        assertEquals("NFC-DEMO0001", response.getBody().get(0).get("nfcUid").asText());
    }

    @Test
    void tickets_organizerByStatus_filtersInSqlAndOmitsMissingNfc() {
        // Given / Arrange
        final String path = "/tickets?eventId=e1&status=valid";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final JsonNode tickets = response.getBody();
        assertTrue(tickets.size() > 0);
        tickets.forEach(t -> {
            assertEquals("e1", t.get("eventId").asText());
            assertEquals("valid", t.get("status").asText());
            assertNoNullFields(t);
        });
    }

    @Test
    void tickets_staffForCheckIn_isAllowedAndVendorIsNot() {
        // Given / Arrange
        final String path = "/tickets?eventId=e2";

        // When / Act
        final ResponseEntity<JsonNode> asStaff = api.get(STAFF, path);
        final ResponseEntity<JsonNode> asVendor = api.get(VENDOR, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, asStaff.getStatusCode());
        assertEquals(40, asStaff.getBody().size());
        assertEquals(HttpStatus.FORBIDDEN, asVendor.getStatusCode());
    }

    @Test
    void ticket_attendeeOwnAndForeign_ownIsReturnedForeignIs404() {
        // Given / Arrange
        final String own = "/tickets/tk-demo";
        final String foreign = "/tickets/tk-e1-001";

        // When / Act
        final ResponseEntity<JsonNode> ownResponse = api.get(ATTENDEE, own);
        final ResponseEntity<JsonNode> foreignResponse = api.get(ATTENDEE, foreign);

        // Then / Assert
        assertEquals(HttpStatus.OK, ownResponse.getStatusCode());
        assertEquals("ord-demo", ownResponse.getBody().get("orderId").asText());
        assertProblem(foreignResponse, HttpStatus.NOT_FOUND, "Không tìm thấy vé");
    }

    @Test
    void ticketTypes_byEvent_returnsTypesWithIsoSalesWindow() {
        // Given / Arrange
        final String path = "/ticket-types?eventId=e1";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final JsonNode types = response.getBody();
        assertEquals(8, types.size());
        types.forEach(t -> {
            assertEquals("e1", t.get("eventId").asText());
            assertTrue(t.get("price").isIntegralNumber());
            assertIsoDate(t.get("salesStart"));
            assertIsoDate(t.get("salesEnd"));
            assertNoNullFields(t);
        });
    }

    @Test
    void discountCodes_byEvent_attendeeSeesTheEventCodes() {
        // Given / Arrange
        final String path = "/discount-codes?eventId=e1";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final JsonNode code = response.getBody().get(0);
        assertEquals(1, response.getBody().size());
        assertEquals("TECH20", code.get("code").asText());
        assertEquals(20, code.get("percent").asInt());
        assertEquals(100, code.get("usageLimit").asInt());
    }

    @Test
    void orders_attendeeWithoutFilter_getsOnlyOwnOrders() {
        // Given / Arrange
        final String path = "/orders?eventId=e1";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(List.of("ord-demo"), texts(response.getBody(), "id"));
        final JsonNode order = response.getBody().get(0);
        assertEquals(1, order.get("items").size());
        assertEquals(1_490_000L, order.get("items").get(0).get("unitPrice").asLong());
        assertFalse(order.has("discountCode"));
        assertIsoDate(order.get("createdAt"));
        assertNoNullFields(order);
    }

    @Test
    void orders_organizerByEvent_returnsEveryOrderWithItems() {
        // Given / Arrange
        final String path = "/orders?eventId=e2";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(40, response.getBody().size());
        response.getBody().forEach(o -> assertTrue(o.get("items").size() > 0));
    }

    @Test
    void orders_staff_isForbidden() {
        // Given / Arrange
        final String path = "/orders?eventId=e1";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(STAFF, path);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }

    @Test
    void order_attendeeForeignOrder_returns404() {
        // Given / Arrange
        final String path = "/orders/ord-e1-001";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng");
    }

    @Test
    void order_organizerById_returnsItems() {
        // Given / Arrange
        final String path = "/orders/ord-demo";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(
                "tt-e1-std",
                response.getBody().get("items").get(0).get("ticketTypeId").asText());
        assertEquals("paid", response.getBody().get("status").asText());
    }

    @ParameterizedTest(name = "{0} GET {1} -> {2}")
    @CsvSource({
        "u-sponsor, /attendees?eventId=e1, 403",
        "u-sponsor, /orders?eventId=e1, 403",
        "u-sponsor, /tickets?eventId=e1, 403",
        "u-vendor, /attendees?eventId=e1, 403",
        "u-vendor, /orders?eventId=e1, 403",
        "u-vendor, /tickets?eventId=e1, 403",
        "u-admin, /attendees?eventId=e1, 200",
        "u-admin, /orders?eventId=e1, 200",
        "u-admin, /tickets?eventId=e1, 200",
        "u-staff, /attendees?eventId=e1, 200",
        "u-staff, /tickets?eventId=e1, 200"
    })
    void readPolicies_byRole_onlyOrganizerStaffAdminAndScopedAttendeeRead(String user, String path, int status) {
        // Given / Arrange
        final HttpStatus expected = HttpStatus.valueOf(status);

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(user, path);

        // Then / Assert
        assertEquals(expected, response.getStatusCode());
        if (expected == HttpStatus.OK) {
            assertTrue(response.getBody().size() > 0);
        }
    }

    @Test
    void tickets_anonymous_returns401() {
        // Given / Arrange
        final String path = "/tickets";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(null, path);

        // Then / Assert
        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
    }
}
