package vn.nhom10.smartevent.attendee;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static vn.nhom10.smartevent.support.ApiTestClient.assertIsoDate;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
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

/** Contract of {@code /attendees} and the attendee import: FE {@code api.attendees} over HTTP. */
class AttendeeApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String ATTENDEE = "u-attendee";
    private static final String STAFF = "u-staff";
    private static final String VENDOR = "u-vendor";

    @Autowired
    private JdbcTemplate jdbc;

    private static List<String> strings(JsonNode array) {
        final List<String> values = new ArrayList<>();
        array.forEach(node -> values.add(node.asText()));
        return values;
    }

    private static Map<String, Object> row(String fullName, String email) {
        final Map<String, Object> row = new LinkedHashMap<>();
        row.put("fullName", fullName);
        row.put("email", email);
        return row;
    }

    private int attendeeCount(String eventId) {
        return jdbc.queryForObject("select count(*) from attendee where event_id = ?", Integer.class, eventId);
    }

    private int auditCount(String userId, String action, String target) {
        return jdbc.queryForObject(
                "select count(*) from audit_log where user_id = ? and action = ? and target = ?",
                Integer.class,
                userId,
                action,
                target);
    }

    @Test
    void list_byEventAndSegment_organizerGetsOnlyMatchingAttendeesWithCollections() {
        // Given / Arrange
        final String path = "/attendees?eventId=e1&segment=vip";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final JsonNode attendees = response.getBody();
        assertEquals(26, attendees.size());
        attendees.forEach(a -> {
            assertEquals("e1", a.get("eventId").asText());
            assertEquals("vip", a.get("segment").asText());
            assertTrue(a.get("interests").isArray());
            assertTrue(a.get("scheduleSessionIds").isArray());
            assertIsoDate(a.get("createdAt"));
            assertNoNullFields(a);
        });
    }

    @Test
    void list_staffForCheckInNames_isAllowed() {
        // Given / Arrange
        final String path = "/attendees?eventId=e2";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(STAFF, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getBody().size() > 0);
    }

    @Test
    void list_attendeeOrVendor_isForbidden() {
        // Given / Arrange
        final String path = "/attendees?eventId=e1";

        // When / Act
        final ResponseEntity<JsonNode> asAttendee = api.get(ATTENDEE, path);
        final ResponseEntity<JsonNode> asVendor = api.get(VENDOR, path);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, asAttendee.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, asVendor.getStatusCode());
    }

    @Test
    void get_attendeeOwnProfile_returnsItWithSchedule() {
        // Given / Arrange
        final String path = "/attendees/att-demo";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final JsonNode attendee = response.getBody();
        assertEquals("Lê Hoàng Anh", attendee.get("fullName").asText());
        assertEquals("Nova Software", attendee.get("company").asText());
        assertEquals(List.of("AI", "Cloud"), strings(attendee.get("interests")));
        assertTrue(strings(attendee.get("scheduleSessionIds")).contains("ses-e1-01"));
    }

    @Test
    void get_attendeeAskingForAnotherAttendee_returns404() {
        // Given / Arrange
        final String path = "/attendees/att-e1-001";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy người tham dự");
    }

    @Test
    void get_organizerUnknownId_returns404() {
        // Given / Arrange
        final String path = "/attendees/att-nope";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy người tham dự");
    }

    @Test
    void toggleSchedule_attendeeOwnSchedule_addsSessionAndAudits() {
        // Given / Arrange
        final String path = "/attendees/att-demo/schedule/ses-e1-03/toggle";

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ATTENDEE, HttpMethod.POST, path, null);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final List<String> schedule = strings(response.getBody().get("scheduleSessionIds"));
        assertTrue(schedule.contains("ses-e1-03"));
        assertTrue(schedule.contains("ses-e1-01"));
        assertEquals(1, auditCount(ATTENDEE, "Cập nhật lịch cá nhân", "ses-e1-03"));
    }

    @Test
    void toggleSchedule_attendeeOnSomeoneElse_returns403() {
        // Given / Arrange
        final String path = "/attendees/att-e1-001/schedule/ses-e1-03/toggle";

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ATTENDEE, HttpMethod.POST, path, null);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertEquals(
                0,
                jdbc.queryForObject(
                        "select count(*) from attendee_schedule where attendee_id = ? and session_id = ?",
                        Integer.class,
                        "att-e1-001",
                        "ses-e1-03"));
    }

    @Test
    void toggleSchedule_unknownSession_returns404() {
        // Given / Arrange
        final String path = "/attendees/att-e1-005/schedule/ses-nope/toggle";

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, path, null);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy phiên");
    }

    @Test
    void toggleSchedule_sessionOfAnotherEvent_returns404AndLeavesSchedule() {
        // Given / Arrange
        final String path = "/attendees/att-e1-005/schedule/ses-e2-01/toggle";

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, path, null);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy phiên");
        assertEquals(
                0,
                jdbc.queryForObject(
                        "select count(*) from attendee_schedule where attendee_id = ? and session_id = ?",
                        Integer.class,
                        "att-e1-005",
                        "ses-e2-01"));
    }

    @Test
    void toggleSchedule_staff_isForbidden() {
        // Given / Arrange
        final String path = "/attendees/att-e1-005/schedule/ses-e1-03/toggle";

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(STAFF, HttpMethod.POST, path, null);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }

    @Test
    void importMany_validRows_createsAllWithDefaultsAndAudits() {
        // Given / Arrange
        final int before = attendeeCount("e2");
        final Map<String, Object> vip = row("Trần Bình", "binh.tran@example.vn");
        vip.put("segment", "vip");
        vip.put("company", "ACME");
        final List<Map<String, Object>> rows = List.of(row("Nguyễn An", "an.nguyen@example.vn"), vip);

        // When / Act
        final ResponseEntity<JsonNode> response =
                api.send(ORGANIZER, HttpMethod.POST, "/events/e2/attendees/import", rows);

        // Then / Assert
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        final JsonNode created = response.getBody();
        assertEquals(2, created.size());
        final JsonNode first = created.get(0);
        assertEquals("e2", first.get("eventId").asText());
        assertEquals("", first.get("phone").asText());
        assertEquals("standard", first.get("segment").asText());
        assertFalse(first.has("company"));
        assertTrue(first.get("id").asText().startsWith("att-"));
        assertNoNullFields(first);
        assertEquals("vip", created.get(1).get("segment").asText());
        assertEquals(before + 2, attendeeCount("e2"));
        assertEquals(1, auditCount(ORGANIZER, "Nhập người tham dự", "e2"));
    }

    @Test
    void importMany_oneBadRow_rejectsAllWithRowErrors() {
        // Given / Arrange
        final int before = attendeeCount("e3");
        final List<Map<String, Object>> rows =
                List.of(row("Nguyễn An", "an@example.vn"), row("Lê Chi", "khong-phai-email"));

        // When / Act
        final ResponseEntity<JsonNode> response =
                api.send(ORGANIZER, HttpMethod.POST, "/events/e3/attendees/import", rows);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Dòng 2: họ tên hoặc email không hợp lệ");
        assertEquals(
                "Dòng 2: họ tên hoặc email không hợp lệ",
                response.getBody().get("errors").get("2").asText());
        assertEquals(before, attendeeCount("e3"));
        assertEquals(0, auditCount(ORGANIZER, "Nhập người tham dự", "e3"));
    }

    @Test
    void importMany_moreThan1000Rows_returns400AndCreatesNothing() {
        // Given / Arrange
        final int before = attendeeCount("e3");
        final List<Map<String, Object>> rows = new ArrayList<>();
        for (int i = 0; i < 1001; i++) {
            rows.add(row("Người " + i, "nguoi" + i + "@example.vn"));
        }

        // When / Act
        final ResponseEntity<JsonNode> response =
                api.send(ORGANIZER, HttpMethod.POST, "/events/e3/attendees/import", rows);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Mỗi lần nhập tối đa 1000 người tham dự");
        assertEquals(before, attendeeCount("e3"));
    }

    @Test
    void importMany_attendee_isForbidden() {
        // Given / Arrange
        final List<Map<String, Object>> rows = List.of(row("Nguyễn An", "an@example.vn"));

        // When / Act
        final ResponseEntity<JsonNode> response =
                api.send(ATTENDEE, HttpMethod.POST, "/events/e1/attendees/import", rows);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }

    @Test
    void list_anonymous_returns401() {
        // Given / Arrange
        final String path = "/attendees";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(null, path);

        // Then / Assert
        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
    }
}
