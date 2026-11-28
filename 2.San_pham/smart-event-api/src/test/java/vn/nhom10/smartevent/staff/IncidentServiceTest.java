package vn.nhom10.smartevent.staff;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditLog;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.admin.dto.AuditLogResponse;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.iot.ZoneRepository;
import vn.nhom10.smartevent.staff.dto.IncidentRequest;

@ExtendWith(MockitoExtension.class)
class IncidentServiceTest {

    private static final String ACTOR = "u-staff";

    @Mock
    private ZoneRepository zones;

    @Mock
    private AuditService audit;

    private IncidentService service;

    @BeforeEach
    void setUp() {
        service = new IncidentService(zones, audit);
    }

    @Test
    void report_descriptionShorterThanTenCharsAfterTrim_throwsValidationBeforeLookup() {
        // Given / Arrange
        final IncidentRequest request = new IncidentRequest("e1", "z-e1-01", "   123456789   ");

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.report(request, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Mô tả tối thiểu 10 ký tự", ex.getDetail());
        verify(zones, never()).existsByIdAndEventId(anyString(), anyString());
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void report_zoneOfAnotherEvent_throwsZoneNotFound() {
        // Given / Arrange
        when(zones.existsByIdAndEventId("z-e1-01", "e2")).thenReturn(false);
        final IncidentRequest request = new IncidentRequest("e2", "z-e1-01", "Cửa cổng A bị kẹt");

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.report(request, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy khu vực", ex.getDetail());
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void report_valid_recordsIncidentWithZoneAndTrimmedDescriptionAndReturnsTheEntry() {
        // Given / Arrange
        final String target = "z-e1-01: Cửa cổng A bị kẹt";
        final AuditLog saved =
                new AuditLog("al-1", ACTOR, "incident.report", target, Instant.parse("2027-03-05T04:00:00Z"));
        when(zones.existsByIdAndEventId("z-e1-01", "e1")).thenReturn(true);
        when(audit.record(ACTOR, AuditActions.INCIDENT_REPORT, target)).thenReturn(saved);
        final IncidentRequest request = new IncidentRequest("e1", "z-e1-01", "  Cửa cổng A bị kẹt  ");

        // When / Act
        final AuditLogResponse response = service.report(request, ACTOR);

        // Then / Assert
        assertEquals("al-1", response.id());
        assertEquals("incident.report", response.action());
        assertEquals(target, response.target());
        assertEquals(ACTOR, response.userId());
    }
}
