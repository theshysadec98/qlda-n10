package vn.nhom10.smartevent.vendor;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static vn.nhom10.smartevent.support.ApiTestClient.assertIsoDate;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.support.ApiIntegrationTest;

/**
 * Contract of {@code /vendors}, {@code /vendor-contracts}, {@code /vendor-deliveries} (FE {@code vendors} mock) with
 * the server-side vendor scoping of Review Focus #1: {@code u-vendor} is linked to {@code v-01}. Each write test
 * advances its own seed delivery.
 */
class VendorApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String VENDOR = "u-vendor";
    private static final String CONTRACT_NOT_FOUND = "Không tìm thấy hợp đồng";
    private static final String TRANSITION_INVALID = "Không thể chuyển sang trạng thái này";
    private static final String DELIVERY_AUDIT = "Cập nhật trạng thái giao hàng";

    @Autowired
    private JdbcTemplate jdbc;

    private static List<String> texts(JsonNode array, String field) {
        final List<String> values = new ArrayList<>();
        array.forEach(node -> values.add(node.get(field).asText()));
        return values;
    }

    private ResponseEntity<JsonNode> advance(String user, String id, String status) {
        return api.send(user, HttpMethod.PATCH, "/vendor-deliveries/" + id + "/status", Map.of("status", status));
    }

    private String statusOf(String deliveryId) {
        return jdbc.queryForObject("select status from vendor_delivery where id = ?", String.class, deliveryId);
    }

    private int auditCount(String userId, String target) {
        return jdbc.queryForObject(
                "select count(*) from audit_log where user_id = ? and action = ? and target = ?",
                Integer.class,
                userId,
                DELIVERY_AUDIT,
                target);
    }

    @Test
    void vendors_organizer_seesEveryVendorInFeShape() {
        // Given / Arrange
        final String path = "/vendors";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(10, response.getBody().size());
        response.getBody().forEach(v -> {
            assertNoNullFields(v);
            assertTrue(v.get("rating").isNumber(), v.toString());
        });
        assertEquals(
                "v-01",
                api.get(ORGANIZER, "/vendors?vendorId=v-01")
                        .getBody()
                        .get(0)
                        .get("id")
                        .asText());
    }

    @Test
    void vendors_vendorAskingForAnotherVendor_stillOnlyGetsItself() {
        // Given / Arrange
        final String path = "/vendors?vendorId=v-02";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(VENDOR, path);
        final ResponseEntity<JsonNode> unfiltered = api.get(VENDOR, "/vendors");

        // Then / Assert
        assertEquals(List.of("v-01"), texts(response.getBody(), "id"));
        assertEquals(List.of("v-01"), texts(unfiltered.getBody(), "id"));
    }

    @Test
    void vendorById_ownKnownForeignAndUnknown() {
        // Given / Arrange
        final String own = "/vendors/v-01";
        final String foreign = "/vendors/v-02";

        // When / Act
        final ResponseEntity<JsonNode> ownResponse = api.get(VENDOR, own);
        final ResponseEntity<JsonNode> foreignResponse = api.get(VENDOR, foreign);
        final ResponseEntity<JsonNode> unknownResponse = api.get(VENDOR, "/vendors/nope");
        final ResponseEntity<JsonNode> organizerResponse = api.get(ORGANIZER, foreign);

        // Then / Assert
        assertEquals(HttpStatus.OK, ownResponse.getStatusCode());
        assertProblem(foreignResponse, HttpStatus.NOT_FOUND, "Không tìm thấy nhà cung cấp");
        assertProblem(unknownResponse, HttpStatus.NOT_FOUND, "Không tìm thấy nhà cung cấp");
        assertEquals(HttpStatus.OK, organizerResponse.getStatusCode());
        assertEquals("v-02", organizerResponse.getBody().get("id").asText());
    }

    @Test
    void contracts_organizerFiltersByEventAndVendor() {
        // Given / Arrange
        final String eventPath = "/vendor-contracts?eventId=e3";
        final String vendorPath = "/vendor-contracts?eventId=e1&vendorId=v-07";

        // When / Act
        final ResponseEntity<JsonNode> byEvent = api.get(ORGANIZER, eventPath);
        final ResponseEntity<JsonNode> byVendor = api.get(ORGANIZER, vendorPath);
        final ResponseEntity<JsonNode> all = api.get(ORGANIZER, "/vendor-contracts");

        // Then / Assert
        assertEquals(3, byEvent.getBody().size());
        byEvent.getBody().forEach(c -> {
            assertNoNullFields(c);
            assertEquals("e3", c.get("eventId").asText());
        });
        assertEquals(List.of("v-07"), texts(byVendor.getBody(), "vendorId"));
        assertEquals(13, all.getBody().size());
    }

    @Test
    void contracts_vendorFilteringByAnotherVendor_onlyGetsOwnContracts() {
        // Given / Arrange
        final String path = "/vendor-contracts?eventId=e1&vendorId=v-02";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(VENDOR, path);
        final ResponseEntity<JsonNode> unfiltered = api.get(VENDOR, "/vendor-contracts");

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(List.of("c-e1-01"), texts(response.getBody(), "id"));
        assertEquals(List.of("v-01"), texts(response.getBody(), "vendorId"));
        assertEquals(List.of("c-e1-01"), texts(unfiltered.getBody(), "id"));
    }

    @Test
    void contractById_foreignVendorGets404IndistinguishableFromUnknown() {
        // Given / Arrange
        final String foreign = "/vendor-contracts/c-e1-02";

        // When / Act
        final ResponseEntity<JsonNode> own = api.get(VENDOR, "/vendor-contracts/c-e1-01");
        final ResponseEntity<JsonNode> foreignResponse = api.get(VENDOR, foreign);
        final ResponseEntity<JsonNode> unknown = api.get(VENDOR, "/vendor-contracts/nope");
        final ResponseEntity<JsonNode> organizer = api.get(ORGANIZER, foreign);

        // Then / Assert
        assertEquals(HttpStatus.OK, own.getStatusCode());
        assertEquals("v-01", own.getBody().get("vendorId").asText());
        assertProblem(foreignResponse, HttpStatus.NOT_FOUND, CONTRACT_NOT_FOUND);
        assertProblem(unknown, HttpStatus.NOT_FOUND, CONTRACT_NOT_FOUND);
        assertEquals(foreignResponse.getBody().get("detail"), unknown.getBody().get("detail"));
        assertEquals(HttpStatus.OK, organizer.getStatusCode());
        assertEquals("v-02", organizer.getBody().get("vendorId").asText());
    }

    @Test
    void deliveries_vendorOnlySeesOwnEvenWithForeignVendorOrContractFilter() {
        // Given / Arrange
        final String foreignVendor = "/vendor-deliveries?eventId=e1&vendorId=v-02";
        final String foreignContract = "/vendor-deliveries?contractId=c-e1-02";

        // When / Act
        final ResponseEntity<JsonNode> byVendor = api.get(VENDOR, foreignVendor);
        final ResponseEntity<JsonNode> byContract = api.get(VENDOR, foreignContract);
        final ResponseEntity<JsonNode> organizer = api.get(ORGANIZER, "/vendor-deliveries?eventId=e1");

        // Then / Assert
        assertEquals(
                List.of("dl-e1-01-1", "dl-e1-01-2"),
                texts(byVendor.getBody(), "id").stream().sorted().toList());
        assertEquals(0, byContract.getBody().size());
        assertEquals(20, organizer.getBody().size());
        organizer.getBody().forEach(d -> {
            assertNoNullFields(d);
            assertIsoDate(d.get("scheduledAt"));
        });
    }

    @Test
    void reads_sponsorStaffAttendeeAndAdmin_areForbidden() {
        // Given / Arrange
        final List<String> users = List.of("u-sponsor", "u-staff", "u-attendee", "u-admin");

        // When / Act / Then / Assert
        for (String user : users) {
            for (String path : List.of("/vendors", "/vendor-contracts", "/vendor-deliveries")) {
                assertEquals(HttpStatus.FORBIDDEN, api.get(user, path).getStatusCode(), user + " " + path);
            }
        }
    }

    @Test
    void updateStatus_organizerAdvancesToTheNextStep_andAuditsWithTheMockLabel() {
        // Given / Arrange
        final String id = "dl-e1-06-1";

        // When / Act
        final ResponseEntity<JsonNode> response = advance(ORGANIZER, id, "in_transit");

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("in_transit", response.getBody().get("status").asText());
        assertEquals(id, response.getBody().get("id").asText());
        assertEquals("in_transit", statusOf(id));
        assertEquals(1, auditCount(ORGANIZER, id));
    }

    @Test
    void updateStatus_owningVendorAdvances() {
        // Given / Arrange
        final String id = "dl-e1-01-2";

        // When / Act
        final ResponseEntity<JsonNode> response = advance(VENDOR, id, "delivered");

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("delivered", statusOf(id));
        assertEquals(1, auditCount(VENDOR, id));
    }

    @Test
    void updateStatus_skippingAStepOrRepeatingOrLeavingInstalled_returns409AndChangesNothing() {
        // Given / Arrange
        final String scheduled = "dl-e1-06-2";
        final String installed = "dl-e1-03-1";

        // When / Act
        final ResponseEntity<JsonNode> skip = advance(ORGANIZER, scheduled, "delivered");
        final ResponseEntity<JsonNode> same = advance(ORGANIZER, scheduled, "scheduled");
        final ResponseEntity<JsonNode> back = advance(ORGANIZER, installed, "delivered");
        final ResponseEntity<JsonNode> past = advance(ORGANIZER, installed, "installed");

        // Then / Assert
        assertProblem(skip, HttpStatus.CONFLICT, TRANSITION_INVALID);
        assertProblem(same, HttpStatus.CONFLICT, TRANSITION_INVALID);
        assertProblem(back, HttpStatus.CONFLICT, TRANSITION_INVALID);
        assertProblem(past, HttpStatus.CONFLICT, TRANSITION_INVALID);
        assertEquals("scheduled", statusOf(scheduled));
        assertEquals("installed", statusOf(installed));
        assertEquals(0, auditCount(ORGANIZER, scheduled));
    }

    @Test
    void updateStatus_foreignVendorGets404AndTheDeliveryIsUntouched() {
        // Given / Arrange
        final String foreign = "dl-e1-08-1";

        // When / Act
        final ResponseEntity<JsonNode> response = advance(VENDOR, foreign, "in_transit");
        final ResponseEntity<JsonNode> unknown = advance(VENDOR, "nope", "in_transit");

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy đợt giao hàng");
        assertProblem(unknown, HttpStatus.NOT_FOUND, "Không tìm thấy đợt giao hàng");
        assertEquals("scheduled", statusOf(foreign));
        assertEquals(0, auditCount(VENDOR, foreign));
    }

    @Test
    void updateStatus_badBodyOrNonPermittedRole_isRejected() {
        // Given / Arrange
        final String id = "dl-e1-09-1";

        // When / Act
        final ResponseEntity<JsonNode> missing =
                api.send(ORGANIZER, HttpMethod.PATCH, "/vendor-deliveries/" + id + "/status", Map.of());
        final ResponseEntity<JsonNode> unknownCode = advance(ORGANIZER, id, "teleported");
        final ResponseEntity<JsonNode> sponsor = advance("u-sponsor", id, "in_transit");
        final ResponseEntity<JsonNode> staff = advance("u-staff", id, "in_transit");
        final ResponseEntity<JsonNode> admin = advance("u-admin", id, "in_transit");
        final ResponseEntity<JsonNode> attendee = advance("u-attendee", id, "in_transit");

        // Then / Assert
        assertProblem(missing, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        assertEquals(
                "Vui lòng chọn trạng thái",
                missing.getBody().get("errors").get("status").asText());
        assertProblem(unknownCode, HttpStatus.BAD_REQUEST, "Dữ liệu gửi lên không hợp lệ");
        assertEquals(HttpStatus.FORBIDDEN, sponsor.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, staff.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, admin.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, attendee.getStatusCode());
        assertEquals("scheduled", statusOf(id));
    }
}
