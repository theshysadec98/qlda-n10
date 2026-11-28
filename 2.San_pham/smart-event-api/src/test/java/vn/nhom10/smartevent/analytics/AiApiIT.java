package vn.nhom10.smartevent.analytics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import vn.nhom10.smartevent.support.ApiIntegrationTest;

/**
 * Contract of {@code /ai/*} (FE {@code ai} mock): roles derived from the FE callers (organizer analytics page for
 * admin/organizer, attendee dashboard/program page for recommendations; the sponsor's booth analytics calls none),
 * errors and response shapes. Value parity with the FE is {@link AiGoldenIT}. Read-only.
 */
class AiApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String ADMIN = "u-admin";
    private static final String ATTENDEE = "u-attendee";

    @Autowired
    private AiService aiService;

    @Autowired
    private ObjectMapper json;

    private ResponseEntity<JsonNode> chat(String user, Object body) {
        return api.send(user, HttpMethod.POST, "/ai/chat", body);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/ai/forecast?eventId=e1", "/ai/staffing?eventId=e1", "/ai/feedback-summary?eventId=e3"})
    void insights_adminAndOrganizer_ok_otherRolesForbidden(String path) {
        // Given / Arrange
        final List<String> denied = List.of("u-staff", ATTENDEE, "u-sponsor", "u-vendor");

        // When / Act
        final ResponseEntity<JsonNode> organizer = api.get(ORGANIZER, path);
        final ResponseEntity<JsonNode> admin = api.get(ADMIN, path);
        final List<Integer> others = denied.stream()
                .map(u -> api.get(u, path).getStatusCode().value())
                .toList();
        final ResponseEntity<JsonNode> anonymous = api.get(null, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, organizer.getStatusCode());
        assertEquals(HttpStatus.OK, admin.getStatusCode());
        assertEquals(List.of(403, 403, 403, 403), others);
        assertEquals(HttpStatus.UNAUTHORIZED, anonymous.getStatusCode());
    }

    @Test
    void forecast_feShape_pastDaysHaveActualFutureDaysDoNot() {
        // Given / Arrange
        final String path = "/ai/forecast?eventId=e1";

        // When / Act
        final JsonNode points = api.get(ORGANIZER, path).getBody();

        // Then / Assert
        assertTrue(points.size() > 2);
        final JsonNode first = points.get(0);
        assertTrue(first.get("date").asText().matches("\\d{4}-\\d{2}-\\d{2}"));
        assertTrue(first.has("predicted"));
        assertTrue(first.has("actual"));
        assertTrue(!points.get(points.size() - 1).has("actual"));
    }

    @Test
    void forecast_unknownEvent_returns404() {
        // Given / Arrange
        final String path = "/ai/forecast?eventId=nope";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy sự kiện");
    }

    @Test
    void forecast_missingEventId_returns400() {
        // Given / Arrange
        final String path = "/ai/forecast";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

    @Test
    void staffing_suggestionsHaveFeShape() {
        // Given / Arrange
        final String path = "/ai/staffing?eventId=e1";

        // When / Act
        final JsonNode rows = api.get(ORGANIZER, path).getBody();

        // Then / Assert
        rows.forEach(row -> {
            assertNoNullFields(row);
            assertTrue(row.get("current").asInt() < row.get("suggested").asInt());
        });
    }

    @Test
    void feedbackSummary_e3_hasTopicsWithSentimentCodes() {
        // Given / Arrange
        final String path = "/ai/feedback-summary?eventId=e3";

        // When / Act
        final JsonNode summary = api.get(ORGANIZER, path).getBody();

        // Then / Assert
        assertTrue(summary.get("topics").size() >= 3);
        summary.get("topics")
                .forEach(t -> assertTrue(t.get("sentiment").asText().matches("pos|neg")));
        assertTrue(summary.get("summary").asText().startsWith("120 phản hồi"));
    }

    @Test
    void recommendations_attendeeAlwaysGetsItsOwn() {
        // Given / Arrange
        final String someoneElse = "/ai/recommendations?attendeeId=att-e1-002&limit=3";
        final JsonNode own = json.valueToTree(aiService.recommendations("att-demo", 3));
        final JsonNode other = json.valueToTree(aiService.recommendations("att-e1-002", 3));

        // When / Act
        final ResponseEntity<JsonNode> mine = api.get(ATTENDEE, someoneElse);

        // Then / Assert
        assertEquals(HttpStatus.OK, mine.getStatusCode());
        assertNotEquals(other, own, "fixture: the two attendees must get different recommendations");
        assertEquals(own, mine.getBody());
        mine.getBody().forEach(r -> {
            assertNoNullFields(r.get("session"));
            assertTrue(r.get("score").asInt() > 0);
            assertTrue(r.get("reason").asText().startsWith("Khớp sở thích"));
        });
    }

    @Test
    void recommendations_limitCapsTheList() {
        // Given / Arrange
        final String path = "/ai/recommendations?attendeeId=att-demo&limit=1";

        // When / Act
        final JsonNode recs = api.get(ATTENDEE, path).getBody();

        // Then / Assert
        assertEquals(1, recs.size());
    }

    @ParameterizedTest
    @ValueSource(strings = {ADMIN, ORGANIZER, "u-staff", "u-sponsor", "u-vendor"})
    void recommendations_otherRoles_forbidden(String user) {
        // Given / Arrange
        final String path = "/ai/recommendations?attendeeId=att-demo";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(user, path);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }

    @Test
    void recommendations_negativeLimit_returns400() {
        // Given / Arrange
        final String path = "/ai/recommendations?attendeeId=att-demo&limit=-1";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ATTENDEE, path);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Giới hạn không được âm");
    }

    @Test
    void chat_revenue_answersTotalWithBreakdown() {
        // Given / Arrange
        final Map<String, String> body = Map.of("eventId", "e1", "question", "doanh thu");

        // When / Act
        final ResponseEntity<JsonNode> response = chat(ADMIN, body);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final String answer = response.getBody().get("answer").asText();
        assertTrue(answer.startsWith("Tổng thu hiện tại của Vietnam Tech Summit 2026 là "));
        assertTrue(answer.contains("₫ (vé: "));
    }

    @Test
    void chat_sponsor_forbidden() {
        // Given / Arrange
        final Map<String, String> body = Map.of("eventId", "e1", "question", "doanh thu");

        // When / Act
        final ResponseEntity<JsonNode> response = chat("u-sponsor", body);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }

    @Test
    void chat_unknownEvent_returns404() {
        // Given / Arrange
        final Map<String, String> body = Map.of("eventId", "nope", "question", "doanh thu");

        // When / Act
        final ResponseEntity<JsonNode> response = chat(ORGANIZER, body);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy sự kiện");
    }

    @Test
    void chat_blankQuestion_returns400() {
        // Given / Arrange
        final Map<String, String> body = Map.of("eventId", "e1", "question", "  ");

        // When / Act
        final ResponseEntity<JsonNode> response = chat(ORGANIZER, body);

        // Then / Assert
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals(
                "Vui lòng nhập câu hỏi",
                response.getBody().get("errors").get("question").asText());
    }

    @Test
    void chat_tooLongQuestion_returns400() {
        // Given / Arrange
        final Map<String, String> body = Map.of("eventId", "e1", "question", "a".repeat(501));

        // When / Act
        final ResponseEntity<JsonNode> response = chat(ORGANIZER, body);

        // Then / Assert
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals(
                "Câu hỏi tối đa 500 ký tự",
                response.getBody().get("errors").get("question").asText());
    }
}
