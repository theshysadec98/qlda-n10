package vn.nhom10.smartevent.budget;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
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
 * Contract of {@code /budget-items} and {@code /incomes} (FE {@code budget} mock). Create tests write to event
 * {@code e3}, the update test touches only {@code bi-e1-15}, so the e1 read assertions stay stable.
 */
class BudgetApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final List<String> OTHERS = List.of("u-admin", "u-staff", "u-attendee", "u-sponsor", "u-vendor");

    @Autowired
    private JdbcTemplate jdbc;

    private static Map<String, Object> body(String id, String eventId, Object planned, Object actual) {
        final Map<String, Object> body = new LinkedHashMap<>();
        if (id != null) {
            body.put("id", id);
        }
        body.put("eventId", eventId);
        body.put("category", "decor");
        body.put("name", "Trang trí sảnh");
        body.put("planned", planned);
        body.put("actual", actual);
        return body;
    }

    private ResponseEntity<JsonNode> put(String user, Map<String, Object> body) {
        return api.send(user, HttpMethod.PUT, "/budget-items", body);
    }

    private int auditCount(String action, String target) {
        return jdbc.queryForObject(
                "select count(*) from audit_log where user_id = ? and action = ? and target = ?",
                Integer.class,
                ORGANIZER,
                action,
                target);
    }

    @Test
    void list_byEvent_returnsFeShapedItemsAndIncomes() {
        // Given / Arrange
        final String items = "/budget-items?eventId=e1";
        final String incomes = "/incomes?eventId=e1";

        // When / Act
        final ResponseEntity<JsonNode> itemResponse = api.get(ORGANIZER, items);
        final ResponseEntity<JsonNode> incomeResponse = api.get(ORGANIZER, incomes);

        // Then / Assert
        assertEquals(HttpStatus.OK, itemResponse.getStatusCode());
        assertEquals(15, itemResponse.getBody().size());
        itemResponse.getBody().forEach(i -> {
            assertNoNullFields(i);
            assertTrue(i.get("planned").isIntegralNumber(), i.toString());
        });
        assertEquals(3, incomeResponse.getBody().size());
        incomeResponse.getBody().forEach(i -> {
            assertNoNullFields(i);
            assertEquals("e1", i.get("eventId").asText());
        });
        assertEquals("inc-e1-other", incomeResponse.getBody().get(0).get("id").asText(), "ordered by id");
    }

    @Test
    void get_knownAndUnknown() {
        // Given / Arrange
        final String known = "/budget-items/bi-e1-01";

        // When / Act
        final ResponseEntity<JsonNode> found = api.get(ORGANIZER, known);
        final ResponseEntity<JsonNode> missing = api.get(ORGANIZER, "/budget-items/nope");

        // Then / Assert
        assertEquals("venue", found.getBody().get("category").asText());
        assertProblem(missing, HttpStatus.NOT_FOUND, "Không tìm thấy khoản ngân sách");
    }

    @Test
    void upsert_withoutId_createsAndAuditsTheNameWithTheMockLabel() {
        // Given / Arrange
        final Map<String, Object> request = body(null, "e3", 1_000_000, 0);

        // When / Act
        final ResponseEntity<JsonNode> response = put(ORGANIZER, request);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final String id = response.getBody().get("id").asText();
        assertTrue(id.startsWith("bi-"), id);
        assertEquals(1_000_000L, response.getBody().get("planned").asLong());
        assertEquals(1, auditCount("Thêm khoản ngân sách", "Trang trí sảnh"));
        assertEquals(1, jdbc.queryForObject("select count(*) from budget_item where id = ?", Integer.class, id));
    }

    @Test
    void upsert_withId_replacesTheItemAndAuditsTheId() {
        // Given / Arrange
        final Map<String, Object> request = body("bi-e1-15", "e1", 7, 9);

        // When / Act
        final ResponseEntity<JsonNode> response = put(ORGANIZER, request);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("bi-e1-15", response.getBody().get("id").asText());
        assertEquals("decor", response.getBody().get("category").asText());
        assertEquals(7L, jdbc.queryForObject("select planned from budget_item where id = 'bi-e1-15'", Long.class));
        assertEquals(1, auditCount("Cập nhật khoản ngân sách", "bi-e1-15"));
    }

    @Test
    void upsert_invalidInput_isRejectedAndNothingIsSaved() {
        // Given / Arrange
        final int before = jdbc.queryForObject("select count(*) from budget_item", Integer.class);
        final Map<String, Object> noName = body(null, "e3", 1, 1);
        noName.put("name", " ");

        // When / Act
        final ResponseEntity<JsonNode> negative = put(ORGANIZER, body(null, "e3", -1, 0));
        final ResponseEntity<JsonNode> fractional = put(ORGANIZER, body(null, "e3", 1.5, 0));
        final ResponseEntity<JsonNode> missingActual = put(ORGANIZER, body(null, "e3", 1, null));
        final ResponseEntity<JsonNode> blankName = put(ORGANIZER, noName);
        final ResponseEntity<JsonNode> unknownId = put(ORGANIZER, body("bi-nope", "e3", 1, 1));
        final ResponseEntity<JsonNode> unknownEvent = put(ORGANIZER, body(null, "e-nope", 1, 1));

        // Then / Assert
        assertProblem(negative, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        assertEquals(
                "Dự toán phải là số nguyên không âm",
                negative.getBody().get("errors").get("planned").asText());
        assertProblem(fractional, HttpStatus.BAD_REQUEST, "Dữ liệu gửi lên không hợp lệ");
        assertEquals(
                "Thực chi phải là số nguyên không âm",
                missingActual.getBody().get("errors").get("actual").asText());
        assertEquals(
                "Nhập tên hạng mục",
                blankName.getBody().get("errors").get("name").asText());
        assertProblem(unknownId, HttpStatus.NOT_FOUND, "Không tìm thấy khoản ngân sách");
        assertProblem(unknownEvent, HttpStatus.NOT_FOUND, "Không tìm thấy sự kiện");
        assertEquals(before, jdbc.queryForObject("select count(*) from budget_item", Integer.class));
    }

    @Test
    void everyRoleButOrganizer_isForbidden() {
        // Given / Arrange
        final List<String> reads = List.of("/budget-items", "/budget-items/bi-e1-01", "/incomes");

        // When / Act / Then / Assert
        for (String user : OTHERS) {
            for (String path : reads) {
                assertEquals(HttpStatus.FORBIDDEN, api.get(user, path).getStatusCode(), user + " " + path);
            }
            assertEquals(HttpStatus.FORBIDDEN, put(user, body(null, "e3", 1, 1)).getStatusCode(), user + " PUT");
        }
    }
}
