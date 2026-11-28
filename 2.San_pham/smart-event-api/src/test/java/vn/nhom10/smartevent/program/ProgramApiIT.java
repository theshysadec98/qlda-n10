package vn.nhom10.smartevent.program;

import static org.junit.jupiter.api.Assertions.assertEquals;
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

/** Contract of {@code /sessions}, {@code /rooms}, {@code /speakers}: FE {@code api.program} over HTTP. */
class ProgramApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String ATTENDEE = "u-attendee";
    private static final String START = "2027-03-06T02:00:00Z";
    private static final String END = "2027-03-06T03:00:00Z";

    @Autowired
    private JdbcTemplate jdbc;

    private static Map<String, Object> sessionBody(String id, String roomId, String startAt, String endAt) {
        final Map<String, Object> body = new LinkedHashMap<>();
        if (id != null) {
            body.put("id", id);
        }
        body.put("eventId", "e1");
        body.put("roomId", roomId);
        body.put("title", "Phiên kiểm thử");
        body.put("track", "AI");
        body.put("startAt", startAt);
        body.put("endAt", endAt);
        body.put("speakerIds", List.of("spk-e1-03", "spk-e1-01"));
        return body;
    }

    private static List<String> strings(JsonNode array) {
        final List<String> values = new ArrayList<>();
        array.forEach(node -> values.add(node.asText()));
        return values;
    }

    private static List<String> texts(JsonNode array, String field) {
        final List<String> values = new ArrayList<>();
        array.forEach(node -> values.add(node.get(field).asText()));
        return values;
    }

    @Test
    void sessions_byEvent_attendeeGetsSessionsWithOrderedSpeakerIds() {
        // Given / Arrange
        final String path = "/sessions?eventId=e1";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final JsonNode sessions = response.getBody();
        assertTrue(sessions.size() > 0);
        sessions.forEach(session -> {
            assertEquals("e1", session.get("eventId").asText());
            assertTrue(session.get("speakerIds").isArray());
            assertIsoDate(session.get("startAt"));
            assertIsoDate(session.get("endAt"));
            assertNoNullFields(session);
        });
        final JsonNode first = sessions.get(0);
        assertEquals("ses-e1-01", first.get("id").asText());
        assertEquals(List.of("spk-e1-01", "spk-e1-06"), strings(first.get("speakerIds")));
    }

    @Test
    void sessions_byRoom_returnsOnlyThatRoom() {
        // Given / Arrange
        final String path = "/sessions?eventId=e1&roomId=r-e1-04";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getBody().size() > 0);
        response.getBody()
                .forEach(
                        session -> assertEquals("r-e1-04", session.get("roomId").asText()));
    }

    @Test
    void sessions_vendorWithoutProgramModule_returns403() {
        // Given / Arrange
        final String vendor = "u-vendor";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(vendor, "/sessions?eventId=e1");

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }

    @Test
    void session_unknownId_returns404WithVietnameseDetail() {
        // Given / Arrange
        final String path = "/sessions/nope";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy phiên");
    }

    @Test
    void rooms_byEvent_returnsThatEventsRooms() {
        // Given / Arrange
        final String path = "/rooms?eventId=e2";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get("u-staff", path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(List.of("r-e2-1", "r-e2-2"), texts(response.getBody(), "id"));
        assertTrue(response.getBody().get(0).get("capacity").isInt());
    }

    @Test
    void speakers_returnsAllSeededSpeakers() {
        // Given / Arrange
        final String path = "/speakers";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(23, response.getBody().size());
        assertNoNullFields(response.getBody().get(0));
    }

    @Test
    void upsert_withoutId_createsSessionReadableByIdAndAuditsIt() {
        // Given / Arrange
        final Map<String, Object> body = sessionBody(null, "r-e1-01", START, END);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.PUT, "/sessions", body);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final String id = response.getBody().get("id").asText();
        assertTrue(id.startsWith("ses-"));
        final JsonNode stored = api.get(ORGANIZER, "/sessions/" + id).getBody();
        assertEquals("Phiên kiểm thử", stored.get("title").asText());
        assertEquals(List.of("spk-e1-03", "spk-e1-01"), strings(stored.get("speakerIds")));
        assertEquals(
                1,
                jdbc.queryForObject(
                        "select count(*) from audit_log where action = ? and target = ?",
                        Integer.class,
                        "Thêm phiên",
                        "Phiên kiểm thử"));
    }

    @Test
    void upsert_withExistingId_replacesTheSessionAndAuditsUpdate() {
        // Given / Arrange
        final Map<String, Object> body = sessionBody("ses-e1-10", "r-e1-03", START, END);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.PUT, "/sessions", body);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final JsonNode stored = api.get(ORGANIZER, "/sessions/ses-e1-10").getBody();
        assertEquals("r-e1-03", stored.get("roomId").asText());
        assertEquals("2027-03-06T02:00:00Z", stored.get("startAt").asText());
        assertEquals(List.of("spk-e1-03", "spk-e1-01"), strings(stored.get("speakerIds")));
        assertEquals(
                1,
                jdbc.queryForObject(
                        "select count(*) from audit_log where action = ? and target = ?",
                        Integer.class,
                        "Cập nhật phiên",
                        "ses-e1-10"));
    }

    @Test
    void upsert_unknownId_returns404() {
        // Given / Arrange
        final Map<String, Object> body = sessionBody("ses-ghost", "r-e1-01", START, END);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.PUT, "/sessions", body);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy phiên");
    }

    @Test
    void upsert_endBeforeStart_returns400WithFormMessage() {
        // Given / Arrange
        final Map<String, Object> body = sessionBody(null, "r-e1-01", END, START);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.PUT, "/sessions", body);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Giờ kết thúc phải sau giờ bắt đầu");
    }

    @Test
    void upsert_roomOfAnotherEvent_returns400() {
        // Given / Arrange
        final Map<String, Object> body = sessionBody(null, "r-e2-1", START, END);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.PUT, "/sessions", body);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Phòng không thuộc sự kiện này");
    }

    @Test
    void upsert_unknownSpeaker_returns400() {
        // Given / Arrange
        final Map<String, Object> body = sessionBody(null, "r-e1-01", START, END);
        body.put("speakerIds", List.of("spk-ghost"));

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.PUT, "/sessions", body);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Diễn giả không tồn tại");
    }

    @Test
    void upsert_attendeeWithViewOnlyAccess_returns403() {
        // Given / Arrange
        final Map<String, Object> body = sessionBody(null, "r-e1-01", START, END);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ATTENDEE, HttpMethod.PUT, "/sessions", body);

        // Then / Assert
        assertProblem(response, HttpStatus.FORBIDDEN, "Bạn không có quyền thực hiện thao tác này");
    }
}
