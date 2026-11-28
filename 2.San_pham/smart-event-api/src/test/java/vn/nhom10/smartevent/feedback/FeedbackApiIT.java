package vn.nhom10.smartevent.feedback;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static vn.nhom10.smartevent.support.ApiTestClient.assertIsoDate;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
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

/**
 * Contract of {@code /feedback} (FE {@code feedback} mock). The seed has feedback only for {@code e3}; the demo
 * attendee {@code att-demo} belongs to {@code e1}, where the submit tests write.
 */
class FeedbackApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String ATTENDEE = "u-attendee";

    @Autowired
    private JdbcTemplate jdbc;

    private static Map<String, Object> survey(Object nps, Object rating, String comment, List<Map<String, Object>> sr) {
        final Map<String, Object> body = new LinkedHashMap<>();
        body.put("eventId", "e1");
        body.put("attendeeId", "att-e3-001");
        body.put("nps", nps);
        body.put("rating", rating);
        body.put("comment", comment);
        body.put("sessionRatings", sr);
        return body;
    }

    private static Map<String, Object> sessionRating(String sessionId, int rating) {
        return Map.of("sessionId", sessionId, "rating", rating);
    }

    private ResponseEntity<JsonNode> submit(String user, Map<String, Object> body) {
        return api.send(user, HttpMethod.POST, "/feedback", body);
    }

    private int feedbackCount() {
        return jdbc.queryForObject("select count(*) from feedback", Integer.class);
    }

    @Test
    void list_organizerSeesTheEventNewestFirstInFeShape() {
        // Given / Arrange
        final String path = "/feedback?eventId=e3";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(120, response.getBody().size());
        String previous = null;
        for (JsonNode f : response.getBody()) {
            assertNoNullFields(f);
            assertIsoDate(f.get("createdAt"));
            assertTrue(f.get("sessionRatings").isArray());
            if (previous != null) {
                assertTrue(previous.compareTo(f.get("createdAt").asText()) >= 0, "newest first");
            }
            previous = f.get("createdAt").asText();
        }
        assertEquals(
                0,
                api.get(ORGANIZER, "/feedback?eventId=e3&attendeeId=nobody")
                        .getBody()
                        .size());
    }

    @Test
    void get_organizerReadsOneWithSessionRatings_unknownIs404() {
        // Given / Arrange
        final String path = "/feedback/fb-e3-001";

        // When / Act
        final ResponseEntity<JsonNode> found = api.get(ORGANIZER, path);
        final ResponseEntity<JsonNode> missing = api.get(ORGANIZER, "/feedback/nope");

        // Then / Assert
        assertEquals(
                "ses-e3-04",
                found.getBody().get("sessionRatings").get(0).get("sessionId").asText());
        assertEquals(
                4, found.getBody().get("sessionRatings").get(0).get("rating").asInt());
        assertProblem(missing, HttpStatus.NOT_FOUND, "Không tìm thấy phản hồi");
    }

    @Test
    void attendee_readsOnlyItsOwnFeedback() {
        // Given / Arrange
        final String others = "/feedback/fb-e3-001";

        // When / Act
        final ResponseEntity<JsonNode> list = api.get(ATTENDEE, "/feedback?attendeeId=att-e3-001");
        final ResponseEntity<JsonNode> foreign = api.get(ATTENDEE, others);

        // Then / Assert
        assertEquals(HttpStatus.OK, list.getStatusCode());
        list.getBody().forEach(f -> assertEquals("att-demo", f.get("attendeeId").asText()));
        assertProblem(foreign, HttpStatus.NOT_FOUND, "Không tìm thấy phản hồi");
    }

    @Test
    void submit_valid_isStoredForTheTokenAttendeeAndAudited() {
        // Given / Arrange
        final Map<String, Object> body =
                survey(9, 4, "Rất tốt", List.of(sessionRating("ses-e1-01", 5), sessionRating("ses-e1-07", 3)));

        // When / Act
        final ResponseEntity<JsonNode> response = submit(ATTENDEE, body);

        // Then / Assert
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        final JsonNode created = response.getBody();
        assertNoNullFields(created);
        assertIsoDate(created.get("createdAt"));
        assertEquals("att-demo", created.get("attendeeId").asText(), "body attendeeId is overwritten");
        assertEquals(9, created.get("nps").asInt());
        assertEquals(
                "ses-e1-07",
                created.get("sessionRatings").get(1).get("sessionId").asText());
        final String id = created.get("id").asText();
        assertEquals(
                "att-demo", jdbc.queryForObject("select attendee_id from feedback where id = ?", String.class, id));
        assertEquals(
                1,
                jdbc.queryForObject(
                        "select count(*) from audit_log where user_id = 'u-attendee' and action = 'Gửi phản hồi'"
                                + " and target = 'e1'",
                        Integer.class));
        assertEquals(
                1, api.get(ATTENDEE, "/feedback?eventId=e1").getBody().size(), "visible in the attendee's own list");
    }

    @Test
    void submit_invalidSurvey_isRejectedAndNothingIsSaved() {
        // Given / Arrange
        final int before = feedbackCount();
        final String longComment = "x".repeat(1001);
        final List<Map<String, Object>> none = List.of();

        // When / Act
        final ResponseEntity<JsonNode> noNps = submit(ATTENDEE, survey(null, 4, "", none));
        final ResponseEntity<JsonNode> npsTooHigh = submit(ATTENDEE, survey(11, 4, "", none));
        final ResponseEntity<JsonNode> noRating = submit(ATTENDEE, survey(5, 0, "", none));
        final ResponseEntity<JsonNode> badSessionRating =
                submit(ATTENDEE, survey(5, 3, "", List.of(sessionRating("ses-e1-01", 6))));
        final ResponseEntity<JsonNode> longText = submit(ATTENDEE, survey(5, 3, longComment, none));
        final ResponseEntity<JsonNode> foreignSession =
                submit(ATTENDEE, survey(5, 3, "", List.of(sessionRating("ses-e3-04", 3))));
        final Map<String, Object> unknownEvent = survey(5, 3, "", none);
        unknownEvent.put("eventId", "e-nope");
        final ResponseEntity<JsonNode> missingEvent = submit(ATTENDEE, unknownEvent);
        final Map<String, Object> otherEvent = survey(5, 3, "", none);
        otherEvent.put("eventId", "e3");
        final ResponseEntity<JsonNode> notRegistered = submit(ATTENDEE, otherEvent);

        // Then / Assert
        assertProblem(noNps, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        assertEquals(
                "Vui lòng chọn điểm NPS",
                noNps.getBody().get("errors").get("nps").asText());
        assertEquals(
                "Vui lòng chọn điểm NPS",
                npsTooHigh.getBody().get("errors").get("nps").asText());
        assertEquals(
                "Vui lòng chọn đánh giá chung",
                noRating.getBody().get("errors").get("rating").asText());
        assertProblem(badSessionRating, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        assertEquals(
                "Nhận xét tối đa 1000 ký tự",
                longText.getBody().get("errors").get("comment").asText());
        assertProblem(foreignSession, HttpStatus.BAD_REQUEST, "Phiên không thuộc sự kiện này");
        assertProblem(missingEvent, HttpStatus.NOT_FOUND, "Không tìm thấy sự kiện");
        assertProblem(notRegistered, HttpStatus.NOT_FOUND, "Không tìm thấy người tham dự");
        assertEquals(before, feedbackCount());
    }

    @Test
    void permissions_matchTheFeScreens() {
        // Given / Arrange
        final Map<String, Object> body = survey(5, 3, "", List.of());

        // When / Act / Then / Assert
        for (String user : List.of("u-staff", "u-sponsor", "u-vendor")) {
            assertEquals(
                    HttpStatus.FORBIDDEN, api.get(user, "/feedback?eventId=e3").getStatusCode(), user + " list");
            assertEquals(HttpStatus.FORBIDDEN, submit(user, body).getStatusCode(), user + " submit");
        }
        assertEquals(HttpStatus.OK, api.get("u-admin", "/feedback?eventId=e3").getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, submit("u-admin", body).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, submit(ORGANIZER, body).getStatusCode());
    }
}
