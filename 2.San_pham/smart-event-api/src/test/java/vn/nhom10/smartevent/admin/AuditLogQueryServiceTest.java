package vn.nhom10.smartevent.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;
import vn.nhom10.smartevent.admin.dto.AuditLogResponse;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;

@ExtendWith(MockitoExtension.class)
class AuditLogQueryServiceTest {

    @Mock
    private AuditLogRepository auditLogs;

    @Test
    void list_negativeLimit_isRejectedWithoutQuerying() {
        // Given / Arrange
        final AuditLogQueryService service = new AuditLogQueryService(auditLogs);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.list(null, -1));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Giới hạn không được âm", ex.getDetail());
        verify(auditLogs, never()).findRows(any(), any());
    }

    @Test
    void list_noLimitOrAboveTheCap_isCappedAt1000() {
        // Given / Arrange
        final AuditLogQueryService service = new AuditLogQueryService(auditLogs);
        final ArgumentCaptor<Pageable> page = ArgumentCaptor.forClass(Pageable.class);

        // When / Act
        service.list(null, null);
        service.list(null, 5000);

        // Then / Assert
        verify(auditLogs, times(2)).findRows(any(), page.capture());
        assertEquals(1000, page.getAllValues().get(0).getPageSize());
        assertEquals(1000, page.getAllValues().get(1).getPageSize());
    }

    @Test
    void list_zeroLimit_returnsEmptyWithoutQuerying() {
        // Given / Arrange
        final AuditLogQueryService service = new AuditLogQueryService(auditLogs);

        // When / Act
        final List<AuditLogResponse> result = service.list(null, 0);

        // Then / Assert
        assertTrue(result.isEmpty());
        verify(auditLogs, never()).findRows(any(), any());
    }
}
