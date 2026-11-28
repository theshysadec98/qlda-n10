package vn.nhom10.smartevent.event;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static vn.nhom10.smartevent.support.ApiTestClient.assertIsoDate;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.support.ApiIntegrationTest;

/** Contract of {@code /milestones} and {@code /tasks}: FE {@code api.milestones} / {@code api.tasks} over HTTP. */
class PlanningApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void milestones_byEvent_returnsThatEventsMilestonesOrderedByDueDate() {
        // Given / Arrange
        final String path = "/milestones?eventId=e1";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final JsonNode milestones = response.getBody();
        assertEquals(6, milestones.size());
        String previousDue = "";
        for (final JsonNode milestone : milestones) {
            assertEquals("e1", milestone.get("eventId").asText());
            assertTrue(milestone.get("done").isBoolean());
            assertIsoDate(milestone.get("dueAt"));
            assertNoNullFields(milestone);
            final String due = milestone.get("dueAt").asText();
            assertTrue(previousDue.compareTo(due) <= 0, "ordered by dueAt");
            previousDue = due;
        }
    }

    @Test
    void milestone_unknownId_returns404WithVietnameseDetail() {
        // Given / Arrange
        final String path = "/milestones/nope";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy mốc tiến độ");
    }

    @Test
    void milestones_attendeeWithoutEventsModule_returns403() {
        // Given / Arrange
        final String attendee = "u-attendee";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(attendee, "/milestones?eventId=e1");

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }

    @Test
    void tasks_byEventAndAssignee_returnsOnlyMatchingTasks() {
        // Given / Arrange
        final String path = "/tasks?eventId=e1&assigneeStaffId=st-e1-25";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get("u-admin", path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        final JsonNode tasks = response.getBody();
        assertEquals(1, tasks.size());
        final JsonNode task = tasks.get(0);
        assertEquals("pt-e1-09", task.get("id").asText());
        assertEquals("st-e1-25", task.get("assigneeStaffId").asText());
        assertIsoDate(task.get("startAt"));
        assertIsoDate(task.get("dueAt"));
        assertTrue(task.get("priority").isTextual());
        assertNoNullFields(task);
    }

    @Test
    void tasks_byStatusCode_returnsOnlyThatStatus() {
        // Given / Arrange
        final String path = "/tasks?eventId=e1&status=doing";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getBody().size() > 0);
        response.getBody()
                .forEach(task -> assertEquals("doing", task.get("status").asText()));
    }

    @Test
    void task_unknownId_returns404WithVietnameseDetail() {
        // Given / Arrange
        final String path = "/tasks/nope";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy công việc");
    }

    @Test
    void updateStatus_organizer_persistsNewStatusAndAuditsIt() {
        // Given / Arrange
        final Map<String, String> body = Map.of("status", "review");

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.PATCH, "/tasks/pt-e1-10/status", body);

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("review", response.getBody().get("status").asText());
        assertEquals(
                "review",
                api.get(ORGANIZER, "/tasks/pt-e1-10").getBody().get("status").asText());
        assertEquals(
                1,
                jdbc.queryForObject(
                        "select count(*) from audit_log where user_id = ? and action = ? and target = ?",
                        Integer.class,
                        ORGANIZER,
                        "Cập nhật trạng thái công việc",
                        "pt-e1-10"));
    }

    @Test
    void updateStatus_unknownTask_returns404() {
        // Given / Arrange
        final Map<String, String> body = Map.of("status", "done");

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.PATCH, "/tasks/nope/status", body);

        // Then / Assert
        assertProblem(response, HttpStatus.NOT_FOUND, "Không tìm thấy công việc");
    }

    @Test
    void updateStatus_unknownStatusCode_returns400MalformedBody() {
        // Given / Arrange
        final Map<String, String> body = Map.of("status", "finished");

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.PATCH, "/tasks/pt-e1-09/status", body);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Dữ liệu gửi lên không hợp lệ");
    }

    @Test
    void updateStatus_missingStatus_returns400WithFieldError() {
        // Given / Arrange
        final Map<String, String> body = Map.of();

        // When / Act
        final ResponseEntity<JsonNode> response = api.send(ORGANIZER, HttpMethod.PATCH, "/tasks/pt-e1-09/status", body);

        // Then / Assert
        assertProblem(response, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        assertEquals(
                "Vui lòng chọn trạng thái",
                response.getBody().get("errors").get("status").asText());
    }

    @Test
    void updateStatus_adminWithViewOnlyAccess_returns403AndKeepsStatus() {
        // Given / Arrange
        final Map<String, String> body = Map.of("status", "done");

        // When / Act
        final ResponseEntity<JsonNode> response = api.send("u-admin", HttpMethod.PATCH, "/tasks/pt-e1-08/status", body);

        // Then / Assert
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertEquals(
                "doing",
                api.get(ORGANIZER, "/tasks/pt-e1-08").getBody().get("status").asText());
    }
}
