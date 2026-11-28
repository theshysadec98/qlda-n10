package vn.nhom10.smartevent.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.common.time.DateRanges;

@ExtendWith(MockitoExtension.class)
class AuditServiceTest {

    private static final Instant NOW = Instant.parse("2027-03-05T04:00:00Z");

    @Mock
    private AuditLogRepository repository;

    @Mock
    private IdGenerator ids;

    @Test
    void record_savesEntryWithGeneratedIdActorActionTargetAndClockTime() {
        // Given / Arrange
        final AuditService service = new AuditService(repository, ids, Clock.fixed(NOW, DateRanges.ZONE));
        when(ids.next("al")).thenReturn("al-x");
        when(repository.save(any(AuditLog.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When / Act
        final AuditLog saved = service.record("u-organizer", AuditActions.TASK_STATUS, "pt-e1-01");

        // Then / Assert
        final ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(repository).save(captor.capture());
        final AuditLog log = captor.getValue();
        assertEquals("al-x", log.getId());
        assertEquals("u-organizer", log.getUserId());
        assertEquals("Cập nhật trạng thái công việc", log.getAction());
        assertEquals("pt-e1-01", log.getTarget());
        assertEquals(NOW, log.getAt());
        assertEquals(log, saved);
    }
}
