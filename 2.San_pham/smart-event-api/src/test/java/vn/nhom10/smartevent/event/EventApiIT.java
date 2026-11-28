package vn.nhom10.smartevent.event;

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

/** Contract of {@code /events}: FE {@code api.events} behaviour (mock.test.ts, events wizard) over HTTP. */
class EventApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String START = "2031-06-10T01:00:00.000Z";
    private static final String END = "2031-06-10T09:00:00.000Z";

    @Autowired
    private JdbcTemplate jdbc;

    private static Map<String, Object> createBody(String name, String startAt, String endAt) {
        final Map<String, Object> body = new LinkedHashMap<>();
        body.put("name", name);
        body.put("venue", "HN");
        body.put("startAt", startAt);
        body.put("endAt", endAt);
        body.put("capacity", 100);
        return body;
    }

    private static List<String> ids(JsonNode array) {
        final List<String> ids = new ArrayList<>();
        array.forEach(node -> ids.add(node.get("id").asText()));
        return ids;
    }

    @Test
    void list_byStatus_returnsOnlyMatchingEventsInFrontendShape() {
        // Given / Arrange
        final String path = "/events?status=published";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final JsonNode events = response.getBody();
        assertEquals(List.of("e2"), ids(events));
        final JsonNode e2 = events.get(0);
        assertEquals("Hội chợ Khởi nghiệp Xanh 2027", e2.get("name").asText());
        assertEquals("hoi-cho-khoi-nghiep-xanh-2027", e2.get("slug").asText());
        assertEquals("published", e2.get("status").asText());
        assertTrue(e2.get("capacity").isInt());
        assertIsoDate(e2.get("startAt"));
        assertIsoDate(e2.get("endAt"));
        assertNoNullFields(e2);
    }

    @Test
    void list_unknownStatusCode_returns400WithVietnameseDetail() {
        // Given / Arrange
        final String path = "/events?status=archived";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Giá trị không hợp lệ: archived");
    }

    /** Pins Spring's fallback to the constant name after the code converter fails (see CodedEnumConverterFactory). */
    @Test
    void list_enumConstantNameInsteadOfCode_isAcceptedBySpringFallback() {
        // Given / Arrange
        final String path = "/events?status=PUBLISHED";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(List.of("e2"), ids(response.getBody()));
    }

    @Test
    void list_attendee_isAllowedBecauseEveryRoleHasTheEventSwitcher() {
        // Given / Arrange
        final String attendee = "u-attendee";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(attendee, "/events");

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(ids(response.getBody()).containsAll(List.of("e1", "e2", "e3")));
    }

    @Test
    void list_withoutToken_returns401() {
        // Given / Arrange
        final String anonymous = null;

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(anonymous, "/events");

        // Then / Assert
        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
    }

    @Test
    void get_unknownId_returns404WithVietnameseDetail() {
        // Given / Arrange
        final String path = "/events/nope";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy sự kiện");
    }

    @Test
    void create_valid_returns201DraftWithSlugAndIsoDatesAndAuditsIt() {
        // Given / Arrange
        final Map<String, Object> body = createBody("Hội thảo Đổi mới", START, END);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, "/events", body);

        // Then / Assert
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        final JsonNode event = response.getBody();
        assertTrue(event.get("id").asText().startsWith("e-"));
        assertEquals("hoi-thao-doi-moi", event.get("slug").asText());
        assertEquals("draft", event.get("status").asText());
        assertEquals("2031-06-10T01:00:00Z", event.get("startAt").asText());
        assertEquals(100, event.get("capacity").asInt());
        assertNoNullFields(event);
        assertEquals(
                1,
                jdbc.queryForObject(
                        "select count(*) from audit_log where user_id = ? and action = ? and target = ?",
                        Integer.class,
                        ORGANIZER,
                        "Tạo sự kiện",
                        "Hội thảo Đổi mới"));
    }

    @Test
    void create_offsetDates_areStoredAsTheSameInstant() {
        // Given / Arrange
        final Map<String, Object> body =
                createBody("Hội thảo giờ địa phương", "2031-06-10T08:00:00+07:00", "2031-06-10T17:00:00+07:00");

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, "/events", body);

        // Then / Assert
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertEquals("2031-06-10T01:00:00Z", response.getBody().get("startAt").asText());
        assertEquals("2031-06-10T10:00:00Z", response.getBody().get("endAt").asText());
    }

    @Test
    void create_sameNameTwice_secondGetsNumberedSlug() {
        // Given / Arrange
        api.send(ORGANIZER, HttpMethod.POST, "/events", createBody("Đêm nhạc trùng tên", START, END));

        // When / Act
        final ResponseEntity<JsonNode> response =
                api.send(ORGANIZER, HttpMethod.POST, "/events", createBody("Đêm nhạc trùng tên", START, END));

        // Then / Assert
        assertEquals("dem-nhac-trung-ten-2", response.getBody().get("slug").asText());
    }

    @Test
    void create_newEvent_hasEmptyChildLists() {
        // Given / Arrange
        final String id = api.send(ORGANIZER, HttpMethod.POST, "/events", createBody("Sự kiện mới", START, END))
                .getBody()
                .get("id")
                .asText();
        final List<String> paths = List.of(
                "/milestones?eventId=" + id, "/tasks?eventId=" + id, "/sessions?eventId=" + id, "/rooms?eventId=" + id);

        // When / Act
        final List<JsonNode> lists =
                paths.stream().map(path -> api.get(ORGANIZER, path).getBody()).toList();

        // Then / Assert
        lists.forEach(list -> {
            assertTrue(list.isArray(), "expected an array: " + list);
            assertEquals(0, list.size());
        });
    }

    @Test
    void create_endBeforeStart_returns400WithWizardMessageAndCreatesNothing() {
        // Given / Arrange
        final Map<String, Object> body = createBody("Sai thời gian", END, START);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, "/events", body);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Thời gian kết thúc phải sau thời gian bắt đầu");
        assertEquals(0, jdbc.queryForObject("select count(*) from event where name = 'Sai thời gian'", Integer.class));
    }

    @Test
    void create_blankNameAndZeroCapacity_returns400WithFieldErrors() {
        // Given / Arrange
        final Map<String, Object> body = createBody(" ", START, END);
        body.put("capacity", 0);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, "/events", body);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        final JsonNode errors = response.getBody().get("errors");
        assertEquals("Vui lòng nhập tên sự kiện", errors.get("name").asText());
        assertEquals("Sức chứa phải lớn hơn 0", errors.get("capacity").asText());
    }

    @Test
    void create_fractionalCapacity_returns400InsteadOfTruncating() {
        // Given / Arrange
        final Map<String, Object> body = createBody("Sức chứa lẻ", START, END);
        body.put("capacity", 1.5);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.POST, "/events", body);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Dữ liệu gửi lên không hợp lệ");
        assertEquals(0, jdbc.queryForObject("select count(*) from event where name = 'Sức chứa lẻ'", Integer.class));
    }

    @Test
    void create_adminWithViewOnlyAccess_returns403() {
        // Given / Arrange
        final Map<String, Object> body = createBody("Không được tạo", START, END);

        // When / Act
        final ResponseEntity<JsonNode> response = api.send("u-admin", HttpMethod.POST, "/events", body);

        // Then / Assert
        assertProblem(response, HttpStatus.FORBIDDEN, "Bạn không có quyền thực hiện thao tác này");
    }
}
