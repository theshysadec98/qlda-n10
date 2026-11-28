package vn.nhom10.smartevent.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static vn.nhom10.smartevent.support.ApiTestClient.assertIsoDate;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.support.ApiIntegrationTest;

/** Contract of {@code /users} and {@code /audit-logs} (FE {@code users} / {@code audit} mocks), admin only. */
class AdminApiIT extends ApiIntegrationTest {

    private static final String ADMIN = "u-admin";

    @Autowired
    private JdbcTemplate jdbc;

    private static List<String> texts(JsonNode array, String field) {
        final List<String> values = new ArrayList<>();
        array.forEach(node -> values.add(node.get(field).asText()));
        return values;
    }

    @Test
    void users_adminListsAllOrByRole_inFeShape() {
        // Given / Arrange
        final String vendorOnly = "/users?role=vendor";

        // When / Act
        final ResponseEntity<JsonNode> all = api.get(ADMIN, "/users");
        final ResponseEntity<JsonNode> vendors = api.get(ADMIN, vendorOnly);
        final ResponseEntity<JsonNode> bad = api.get(ADMIN, "/users?role=boss");

        // Then / Assert
        assertEquals(6, all.getBody().size());
        all.getBody().forEach(u -> assertNoNullFields(u));
        assertEquals(List.of("u-vendor"), texts(vendors.getBody(), "id"));
        assertEquals("v-01", vendors.getBody().get(0).get("vendorId").asText());
        assertEquals(HttpStatus.BAD_REQUEST, bad.getStatusCode());
    }

    @Test
    void user_byId_andUnknown() {
        // Given / Arrange
        final String path = "/users/u-attendee";

        // When / Act
        final ResponseEntity<JsonNode> found = api.get(ADMIN, path);
        final ResponseEntity<JsonNode> missing = api.get(ADMIN, "/users/nope");

        // Then / Assert
        assertEquals("attendee", found.getBody().get("role").asText());
        assertEquals("att-demo", found.getBody().get("attendeeId").asText());
        assertProblem(missing, HttpStatus.NOT_FOUND, "Không tìm thấy người dùng");
    }

    @Test
    void auditLogs_newestFirstWithLimitAndUserFilter() {
        // Given / Arrange
        final int total = jdbc.queryForObject("select count(*) from audit_log", Integer.class);

        // When / Act
        final ResponseEntity<JsonNode> all = api.get(ADMIN, "/audit-logs");
        final ResponseEntity<JsonNode> limited = api.get(ADMIN, "/audit-logs?limit=3");
        final ResponseEntity<JsonNode> mine = api.get(ADMIN, "/audit-logs?userId=u-admin");
        final ResponseEntity<JsonNode> none = api.get(ADMIN, "/audit-logs?limit=0");

        // Then / Assert
        assertEquals(total, all.getBody().size());
        final List<String> times = texts(all.getBody(), "at");
        assertEquals(times.stream().sorted(Comparator.reverseOrder()).toList(), times);
        all.getBody().forEach(l -> {
            assertNoNullFields(l);
            assertIsoDate(l.get("at"));
        });
        assertEquals(texts(all.getBody(), "id").subList(0, 3), texts(limited.getBody(), "id"));
        assertFalse(mine.getBody().isEmpty());
        mine.getBody().forEach(l -> assertEquals("u-admin", l.get("userId").asText()));
        assertTrue(none.getBody().isEmpty());
    }

    @Test
    void auditLogs_sameTimestamp_latestInsertionFirst() {
        // Given / Arrange
        jdbc.update("insert into audit_log (id, user_id, action, target, at) values"
                + " ('al-tie-z', 'u-vendor', 'x', 't1', '2099-01-01T00:00:00Z')");
        jdbc.update("insert into audit_log (id, user_id, action, target, at) values"
                + " ('al-tie-a', 'u-vendor', 'x', 't2', '2099-01-01T00:00:00Z')");

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ADMIN, "/audit-logs?userId=u-vendor&limit=2");

        // Then / Assert
        assertEquals(List.of("al-tie-a", "al-tie-z"), texts(response.getBody(), "id"));
    }

    @Test
    void auditLog_byId_unknownAndNegativeLimit() {
        // Given / Arrange
        final String path = "/audit-logs/al-01";

        // When / Act
        final ResponseEntity<JsonNode> found = api.get(ADMIN, path);
        final ResponseEntity<JsonNode> missing = api.get(ADMIN, "/audit-logs/nope");
        final ResponseEntity<JsonNode> negative = api.get(ADMIN, "/audit-logs?limit=-1");

        // Then / Assert
        assertEquals("Đăng nhập hệ thống", found.getBody().get("action").asText());
        assertProblem(missing, HttpStatus.NOT_FOUND, "Không tìm thấy nhật ký");
        assertProblem(negative, HttpStatus.BAD_REQUEST, "Giới hạn không được âm");
    }

    @Test
    void everyRoleButAdmin_isForbidden() {
        // Given / Arrange
        final List<String> paths = List.of("/users", "/users/u-admin", "/audit-logs", "/audit-logs/al-01");

        // When / Act / Then / Assert
        for (String user : List.of("u-organizer", "u-staff", "u-attendee", "u-sponsor", "u-vendor")) {
            for (String path : paths) {
                assertEquals(HttpStatus.FORBIDDEN, api.get(user, path).getStatusCode(), user + " " + path);
            }
        }
    }
}
