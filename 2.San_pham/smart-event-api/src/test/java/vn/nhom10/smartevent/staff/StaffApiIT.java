package vn.nhom10.smartevent.staff;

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

/** Contract of {@code /staff}, {@code /shifts}, {@code /incidents} (FE {@code staff} mock behaviour). */
class StaffApiIT extends ApiIntegrationTest {

    private static final String STAFF = "u-staff";
    private static final String ORGANIZER = "u-organizer";
    private static final String START = "2030-01-05T01:00:00Z";
    private static final String END = "2030-01-05T05:00:00Z";

    @Autowired
    private JdbcTemplate jdbc;

    private static Map<String, Object> shift(String staffId, String zoneId, String startAt, String endAt) {
        final Map<String, Object> body = new LinkedHashMap<>();
        body.put("staffId", staffId);
        body.put("zoneId", zoneId);
        body.put("startAt", startAt);
        body.put("endAt", endAt);
        return body;
    }

    private static Map<String, Object> incident(String eventId, String zoneId, String description) {
        final Map<String, Object> body = new LinkedHashMap<>();
        body.put("eventId", eventId);
        body.put("zoneId", zoneId);
        body.put("description", description);
        return body;
    }

    private static List<String> texts(JsonNode array, String field) {
        final List<String> values = new ArrayList<>();
        array.forEach(node -> values.add(node.get(field).asText()));
        return values;
    }

    @Test
    void list_byEvent_returnsFeShapedStaff() {
        // Given / Arrange
        final String path = "/staff?eventId=e1";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(30, response.getBody().size());
        response.getBody().forEach(s -> {
            assertNoNullFields(s);
            assertEquals("e1", s.get("eventId").asText());
            assertTrue(s.get("isVolunteer").isBoolean(), s.toString());
            assertFalse(s.has("volunteer"));
        });
    }

    @Test
    void get_knownAndUnknownStaff() {
        // Given / Arrange
        final String known = "/staff/st-e1-01";

        // When / Act
        final ResponseEntity<JsonNode> found = api.get(STAFF, known);
        final ResponseEntity<JsonNode> missing = api.get(STAFF, "/staff/nope");

        // Then / Assert
        assertEquals(HttpStatus.OK, found.getStatusCode());
        assertEquals("Phạm Minh Khôi", found.getBody().get("fullName").asText());
        assertEquals("checkin", found.getBody().get("position").asText());
        assertFalse(found.getBody().get("isVolunteer").asBoolean());
        assertProblem(missing, HttpStatus.NOT_FOUND, "Không tìm thấy nhân sự");
    }

    @Test
    void staffEndpoints_vendorIsForbidden() {
        // Given / Arrange
        final String vendor = "u-vendor";

        // When / Act
        final ResponseEntity<JsonNode> staff = api.get(vendor, "/staff?eventId=e1");
        final ResponseEntity<JsonNode> shifts = api.get(vendor, "/shifts");
        final ResponseEntity<JsonNode> incident =
                api.send(vendor, HttpMethod.POST, "/incidents", incident("e1", "z-e1-01", "Cửa cổng A bị kẹt"));

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, staff.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, shifts.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, incident.getStatusCode());
    }

    @Test
    void shifts_staffAskingForAnotherStaffMember_getsOnlyOwnShifts() {
        // Given / Arrange
        final String path = "/shifts?staffId=st-e1-02";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(STAFF, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(List.of("sh-e1-01-1", "sh-e1-01-2"), texts(response.getBody(), "id"));
        assertIsoDate(response.getBody().get(0).get("attendedAt"));
        assertFalse(response.getBody().get(1).has("attendedAt"));
    }

    @Test
    void shifts_organizerByZone_filtersInSql() {
        // Given / Arrange
        final String path = "/shifts?zoneId=z-e1-03";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getBody().size() > 0);
        response.getBody().forEach(s -> assertEquals("z-e1-03", s.get("zoneId").asText()));
    }

    @Test
    void assignShift_overlappingShift_isCreatedWithoutAttendanceAndAudited() {
        // Given / Arrange
        final Map<String, Object> body = shift("st-e1-05", "z-e1-02", START, END);
        api.send(ORGANIZER, HttpMethod.POST, "/shifts", shift("st-e1-05", "z-e1-01", START, END));

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, "/shifts", body);

        // Then / Assert
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        final JsonNode created = response.getBody();
        final String id = created.get("id").asText();
        assertTrue(id.startsWith("sh-"));
        assertFalse(created.has("attendedAt"));
        assertNoNullFields(created);
        assertEquals("2030-01-05T01:00:00Z", created.get("startAt").asText());
        assertTrue(texts(api.get(ORGANIZER, "/shifts?staffId=st-e1-05").getBody(), "id")
                .contains(id));
        assertEquals(
                1,
                jdbc.queryForObject(
                        "select count(*) from audit_log where user_id = 'u-organizer' and action = 'Phân công ca'"
                                + " and target = ?",
                        Integer.class,
                        id));
    }

    @Test
    void assignShift_unknownStaffUnknownZoneOrEmptyRange_isRejectedLikeTheMock() {
        // Given / Arrange
        final int before = jdbc.queryForObject("select count(*) from shift", Integer.class);

        // When / Act
        final ResponseEntity<JsonNode> staff =
                api.send(ORGANIZER, HttpMethod.POST, "/shifts", shift("nope", "z-e1-01", START, END));
        final ResponseEntity<JsonNode> zone =
                api.send(ORGANIZER, HttpMethod.POST, "/shifts", shift("st-e1-01", "nope", START, END));
        final ResponseEntity<JsonNode> range =
                api.send(ORGANIZER, HttpMethod.POST, "/shifts", shift("st-e1-01", "z-e1-01", START, START));
        final ResponseEntity<JsonNode> blank =
                api.send(ORGANIZER, HttpMethod.POST, "/shifts", shift("", "z-e1-01", START, END));

        // Then / Assert
        assertProblem(staff, HttpStatus.NOT_FOUND, "Không tìm thấy nhân sự");
        assertProblem(zone, HttpStatus.NOT_FOUND, "Không tìm thấy khu vực");
        assertProblem(range, HttpStatus.BAD_REQUEST, "Giờ kết thúc phải sau giờ bắt đầu");
        assertProblem(blank, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        assertEquals(
                "Vui lòng chọn nhân sự",
                blank.getBody().get("errors").get("staffId").asText());
        assertEquals(before, jdbc.queryForObject("select count(*) from shift", Integer.class));
    }

    @Test
    void assignShift_staffRole_isForbidden() {
        // Given / Arrange
        final Map<String, Object> body = shift("st-e1-01", "z-e1-01", START, END);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(STAFF, HttpMethod.POST, "/shifts", body);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }

    @Test
    void reportIncident_staff_writesIncidentReportAuditAndReturnsIt() {
        // Given / Arrange
        final Map<String, Object> body = incident("e1", "z-e1-01", "  Cửa cổng A bị kẹt  ");

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(STAFF, HttpMethod.POST, "/incidents", body);

        // Then / Assert
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        final JsonNode log = response.getBody();
        assertNoNullFields(log);
        assertEquals("u-staff", log.get("userId").asText());
        assertEquals("incident.report", log.get("action").asText());
        assertEquals("z-e1-01: Cửa cổng A bị kẹt", log.get("target").asText());
        assertIsoDate(log.get("at"));
        assertEquals(
                "incident.report",
                jdbc.queryForObject(
                        "select action from audit_log where id = ?",
                        String.class,
                        log.get("id").asText()));
    }

    @Test
    void reportIncident_zoneOfAnotherEventOrShortDescription_isRejected() {
        // Given / Arrange
        final Map<String, Object> otherEvent = incident("e2", "z-e1-01", "Cửa cổng A bị kẹt");
        final Map<String, Object> shortText = incident("e1", "z-e1-01", "   kẹt cửa  ");
        final Map<String, Object> longText = incident("e1", "z-e1-01", "x".repeat(901));

        // When / Act
        final ResponseEntity<JsonNode> zone = api.send(ORGANIZER, HttpMethod.POST, "/incidents", otherEvent);
        final ResponseEntity<JsonNode> tooShort = api.send(ORGANIZER, HttpMethod.POST, "/incidents", shortText);
        final ResponseEntity<JsonNode> tooLong = api.send(ORGANIZER, HttpMethod.POST, "/incidents", longText);

        // Then / Assert
        assertProblem(zone, HttpStatus.NOT_FOUND, "Không tìm thấy khu vực");
        assertProblem(tooShort, HttpStatus.BAD_REQUEST, "Mô tả tối thiểu 10 ký tự");
        assertProblem(tooLong, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        assertEquals(
                "Mô tả tối đa 900 ký tự",
                tooLong.getBody().get("errors").get("description").asText());
    }
}
