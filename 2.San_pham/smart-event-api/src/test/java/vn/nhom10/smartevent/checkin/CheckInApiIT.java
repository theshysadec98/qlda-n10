package vn.nhom10.smartevent.checkin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static vn.nhom10.smartevent.support.ApiTestClient.assertIsoDate;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.StreamSupport;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.support.ApiIntegrationTest;

/**
 * Contract of {@code /checkins}: the FE {@code checkins} mock behaviour over HTTP. Each write test scans its own
 * ticket so tests of the class stay independent (seed: {@code VTS-DEMO-01} valid, {@code VTS-0020} cancelled,
 * {@code XAN-0001} of e2).
 */
class CheckInApiIT extends ApiIntegrationTest {

    private static final String STAFF = "u-staff";
    private static final String ORGANIZER = "u-organizer";

    @Autowired
    private JdbcTemplate jdbc;

    private static Map<String, Object> body(String code, String staffId) {
        final Map<String, Object> body = new LinkedHashMap<>();
        body.put("code", code);
        body.put("eventId", "e1");
        body.put("method", "qr");
        body.put("gate", "Cổng A");
        body.put("staffId", staffId);
        return body;
    }

    private ResponseEntity<JsonNode> scan(String user, String code) {
        return api.send(user, HttpMethod.POST, "/checkins", body(code, "st-e1-05"));
    }

    private int count(String sql, Object... args) {
        return jdbc.queryForObject(sql, Integer.class, args);
    }

    @Test
    void checkIn_demoTicketTwice_firstOkThenAlreadyUsedWithOneRowAndOneAudit() {
        // Given / Arrange
        final int before = count("select count(*) from check_in where event_id = 'e1'");

        // When / Act
        final ResponseEntity<JsonNode> first = scan(STAFF, "VTS-DEMO-01");
        final ResponseEntity<JsonNode> second = scan(STAFF, "  vts-demo-01 ");

        // Then / Assert
        assertEquals(HttpStatus.OK, first.getStatusCode());
        final JsonNode ok = first.getBody();
        assertTrue(ok.get("ok").asBoolean());
        assertFalse(ok.has("reason"));
        assertEquals("used", ok.get("ticket").get("status").asText());
        final JsonNode checkIn = ok.get("checkIn");
        assertNoNullFields(checkIn);
        assertEquals("tk-demo", checkIn.get("ticketId").asText());
        assertEquals("st-e1-01", checkIn.get("staffId").asText(), "staff callers always scan as themselves");
        assertEquals("qr", checkIn.get("method").asText());
        assertEquals("Cổng A", checkIn.get("gate").asText());
        assertTrue(checkIn.get("id").asText().startsWith("ci-"));
        assertIsoDate(checkIn.get("at"));
        assertEquals(HttpStatus.OK, second.getStatusCode());
        assertFalse(second.getBody().get("ok").asBoolean());
        assertEquals("already_used", second.getBody().get("reason").asText());
        assertEquals("VTS-DEMO-01", second.getBody().get("ticket").get("code").asText());
        assertFalse(second.getBody().has("checkIn"));
        assertEquals(before + 1, count("select count(*) from check_in where event_id = 'e1'"));
        assertEquals("used", jdbc.queryForObject("select status from ticket where id = 'tk-demo'", String.class));
        assertEquals(
                "u-staff",
                jdbc.queryForObject("select checked_in_by from check_in where ticket_id = 'tk-demo'", String.class));
        assertEquals(
                1,
                count("select count(*) from audit_log where user_id = 'u-staff' and action = 'Check-in vé'"
                        + " and target = 'VTS-DEMO-01'"));
    }

    @Test
    void checkIn_paddedLowerCaseCodeOfAnotherValidTicket_isMatchedAndRecordedForTheGivenStaffByOrganizer() {
        // Given / Arrange
        final String code = jdbc.queryForObject(
                "select code from ticket where event_id = 'e1' and status = 'valid' and code <> 'VTS-DEMO-01'"
                        + " order by code limit 1",
                String.class);

        // When / Act
        final ResponseEntity<JsonNode> response =
                api.send(ORGANIZER, HttpMethod.POST, "/checkins", body("  " + code.toLowerCase() + " ", "st-e1-02"));

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getBody().get("ok").asBoolean());
        assertEquals(code, response.getBody().get("ticket").get("code").asText());
        assertEquals(
                "st-e1-02", response.getBody().get("checkIn").get("staffId").asText());
    }

    @Test
    void checkIn_unknownCode_returnsNotFoundAndWritesNoRowAndNoAudit() {
        // Given / Arrange
        final int checkIns = count("select count(*) from check_in");
        final int audits = count("select count(*) from audit_log");

        // When / Act
        final ResponseEntity<JsonNode> response = scan(STAFF, "abc");

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertFalse(response.getBody().get("ok").asBoolean());
        assertEquals("not_found", response.getBody().get("reason").asText());
        assertFalse(response.getBody().has("ticket"));
        assertEquals(checkIns, count("select count(*) from check_in"));
        assertEquals(audits, count("select count(*) from audit_log"));
    }

    @Test
    void checkIn_ticketOfAnotherEvent_returnsWrongEventWithTheTicket() {
        // Given / Arrange
        final String code = "XAN-0001";

        // When / Act
        final ResponseEntity<JsonNode> response = scan(STAFF, code);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("wrong_event", response.getBody().get("reason").asText());
        assertEquals("e2", response.getBody().get("ticket").get("eventId").asText());
        assertEquals("valid", jdbc.queryForObject("select status from ticket where code = ?", String.class, code));
    }

    @Test
    void checkIn_cancelledTicket_returnsCancelled() {
        // Given / Arrange
        final String code = "VTS-0020";

        // When / Act
        final ResponseEntity<JsonNode> response = scan(STAFF, code);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("cancelled", response.getBody().get("reason").asText());
        assertEquals("cancelled", response.getBody().get("ticket").get("status").asText());
    }

    @Test
    void checkIn_blankCode_returnsEmpty() {
        // Given / Arrange
        final String code = "  ";

        // When / Act
        final ResponseEntity<JsonNode> response = scan(STAFF, code);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertFalse(response.getBody().get("ok").asBoolean());
        assertEquals("empty", response.getBody().get("reason").asText());
    }

    @Test
    void checkIn_missingCodeOrMethod_returns400() {
        // Given / Arrange
        final Map<String, Object> noCode = body("x", "st-e1-01");
        noCode.remove("code");
        final Map<String, Object> noMethod = body("x", "st-e1-01");
        noMethod.remove("method");

        // When / Act
        final ResponseEntity<JsonNode> withoutCode = api.send(STAFF, HttpMethod.POST, "/checkins", noCode);
        final ResponseEntity<JsonNode> withoutMethod = api.send(STAFF, HttpMethod.POST, "/checkins", noMethod);

        // Then / Assert
        assertProblem(withoutCode, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        assertEquals(
                "Chưa nhập mã vé",
                withoutCode.getBody().get("errors").get("code").asText());
        assertProblem(withoutMethod, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
    }

    @Test
    void checkIn_organizerSendingItsUserIdAsStaff_isOkWithNullStaffAndOrganizerAsRecorder() {
        // Given / Arrange
        final String code = jdbc.queryForObject(
                "select code from ticket where event_id = 'e1' and status = 'valid' and code <> 'VTS-DEMO-01'"
                        + " order by code offset 1 limit 1",
                String.class);

        // When / Act
        final ResponseEntity<JsonNode> response =
                api.send(ORGANIZER, HttpMethod.POST, "/checkins", body(code, "u-organizer"));

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getBody().get("ok").asBoolean());
        final JsonNode checkIn = response.getBody().get("checkIn");
        assertEquals("u-organizer", checkIn.get("staffId").asText(), "FE shape: staff_id ?? checked_in_by");
        final Map<String, Object> row = jdbc.queryForMap(
                "select staff_id, checked_in_by from check_in where id = ?",
                checkIn.get("id").asText());
        assertNull(row.get("staff_id"));
        assertEquals("u-organizer", row.get("checked_in_by"));
    }

    @Test
    void list_staffFilter_matchesTheDisplayedStaffIdIncludingTheRecorderFallback() {
        // Given / Arrange
        final String code = jdbc.queryForObject(
                "select code from ticket where event_id = 'e1' and status = 'valid' and code <> 'VTS-DEMO-01'"
                        + " order by code offset 2 limit 1",
                String.class);
        final ResponseEntity<JsonNode> scanned =
                api.send(ORGANIZER, HttpMethod.POST, "/checkins", body(code, "u-organizer"));
        final String checkInId = scanned.getBody().get("checkIn").get("id").asText();

        // When / Act
        final ResponseEntity<JsonNode> filtered = api.get(ORGANIZER, "/checkins?eventId=e1&staffId=u-organizer");

        // Then / Assert
        assertEquals(HttpStatus.OK, filtered.getStatusCode());
        assertTrue(
                StreamSupport.stream(filtered.getBody().spliterator(), false)
                        .anyMatch(c -> checkInId.equals(c.get("id").asText())),
                "a check-in shown with staffId = checked_in_by must be found by that staffId");
        filtered.getBody()
                .forEach(c -> assertEquals("u-organizer", c.get("staffId").asText()));
    }

    @Test
    void checkIn_attendeeAndVendor_areForbidden() {
        // Given / Arrange
        final String code = "VTS-0020";

        // When / Act
        final ResponseEntity<JsonNode> asAttendee = scan("u-attendee", code);
        final ResponseEntity<JsonNode> asVendor = scan("u-vendor", code);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, asAttendee.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, asVendor.getStatusCode());
    }

    @Test
    void list_staff_seesTheWholeEventAndCanFilterByStaff() {
        // Given / Arrange
        final int eventTotal = count("select count(*) from check_in where event_id = 'e3'");

        // When / Act
        final ResponseEntity<JsonNode> all = api.get(STAFF, "/checkins?eventId=e3");
        final ResponseEntity<JsonNode> filtered = api.get(STAFF, "/checkins?eventId=e3&staffId=st-e3-02");

        // Then / Assert
        assertEquals(HttpStatus.OK, all.getStatusCode());
        assertEquals(eventTotal, all.getBody().size());
        assertEquals(67, filtered.getBody().size());
        filtered.getBody()
                .forEach(c -> assertEquals("st-e3-02", c.get("staffId").asText()));
    }

    @Test
    void list_organizerByEventAndStaff_filtersInSql() {
        // Given / Arrange
        final String path = "/checkins?eventId=e3&staffId=st-e3-01";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(64, response.getBody().size());
        response.getBody().forEach(c -> {
            assertEquals("e3", c.get("eventId").asText());
            assertNoNullFields(c);
            assertIsoDate(c.get("at"));
        });
    }

    @Test
    void list_adminIsAllowedAndSponsorIsNot() {
        // Given / Arrange
        final String path = "/checkins?eventId=e3";

        // When / Act
        final ResponseEntity<JsonNode> asAdmin = api.get("u-admin", path);
        final ResponseEntity<JsonNode> asSponsor = api.get("u-sponsor", path);

        // Then / Assert
        assertEquals(HttpStatus.OK, asAdmin.getStatusCode());
        assertEquals(131, asAdmin.getBody().size());
        assertEquals(HttpStatus.FORBIDDEN, asSponsor.getStatusCode());
    }

    @Test
    void get_anyCheckInForStaffAndOrganizerAndUnknownIs404() {
        // Given / Arrange
        final String foreign = "ci-tk-e1-003";

        // When / Act
        final ResponseEntity<JsonNode> staffResponse = api.get(STAFF, "/checkins/" + foreign);
        final ResponseEntity<JsonNode> organizerResponse = api.get(ORGANIZER, "/checkins/" + foreign);
        final ResponseEntity<JsonNode> missing = api.get(STAFF, "/checkins/nope");

        // Then / Assert
        assertEquals(HttpStatus.OK, staffResponse.getStatusCode());
        assertEquals("st-e1-10", staffResponse.getBody().get("staffId").asText());
        assertEquals(HttpStatus.OK, organizerResponse.getStatusCode());
        assertProblem(missing, HttpStatus.NOT_FOUND, "Không tìm thấy lượt check-in");
    }

    @Test
    void seed_checkedInBy_isTheStaffMembersUserElseTheOrganizer() {
        // Given / Arrange
        final String sql = "select distinct checked_in_by from check_in where staff_id = ? and id like 'ci-tk-%'";

        // When / Act
        final List<String> linked = jdbc.queryForList(sql, String.class, "st-e1-01");
        final List<String> unlinked = jdbc.queryForList(sql, String.class, "st-e3-01");

        // Then / Assert
        assertEquals(List.of("u-staff"), linked);
        assertEquals(List.of("u-organizer"), unlinked);
    }
}
