package vn.nhom10.smartevent.event;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.event.dto.PlanTaskResponse;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private PlanTaskRepository tasks;

    @Mock
    private AuditService audit;

    private TaskService service;

    @BeforeEach
    void setUp() {
        service = new TaskService(tasks, audit);
    }

    @Test
    void updateStatus_unknownTask_throwsNotFoundAndAuditsNothing() {
        // Given / Arrange
        when(tasks.findById("nope")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex =
                assertThrows(ApiException.class, () -> service.updateStatus("nope", TaskStatus.DONE, "u-organizer"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy công việc", ex.getDetail());
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void updateStatus_existingTask_changesStatusAndAuditsTaskId() {
        // Given / Arrange
        final PlanTask task = new PlanTask(
                "pt-1",
                "e1",
                "Chốt diễn giả",
                null,
                TaskStatus.TODO,
                Instant.parse("2027-03-01T01:00:00Z"),
                Instant.parse("2027-03-04T01:00:00Z"),
                Priority.HIGH);
        when(tasks.findById("pt-1")).thenReturn(Optional.of(task));

        // When / Act
        final PlanTaskResponse updated = service.updateStatus("pt-1", TaskStatus.DONE, "u-organizer");

        // Then / Assert
        assertEquals(TaskStatus.DONE, updated.status());
        assertEquals(TaskStatus.DONE, task.getStatus());
        verify(audit).record("u-organizer", AuditActions.TASK_STATUS, "pt-1");
    }
}
