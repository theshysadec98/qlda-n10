package vn.nhom10.smartevent.analytics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Collections;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.analytics.dto.FeedbackSummaryResponse;
import vn.nhom10.smartevent.attendee.AttendeeRepository;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.feedback.FeedbackRepository;
import vn.nhom10.smartevent.iot.ReadingRepository;
import vn.nhom10.smartevent.iot.ZoneRepository;
import vn.nhom10.smartevent.program.SessionRepository;
import vn.nhom10.smartevent.staff.ShiftRepository;

@ExtendWith(MockitoExtension.class)
class AiServiceTest {

    @Mock
    private EventRepository events;

    @Mock
    private AttendeeRepository attendees;

    @Mock
    private SessionRepository sessions;

    @Mock
    private ZoneRepository zones;

    @Mock
    private ShiftRepository shifts;

    @Mock
    private ReadingRepository readings;

    @Mock
    private FeedbackRepository feedback;

    private AiService service;

    @BeforeEach
    void setUp() {
        service = new AiService(events, attendees, sessions, zones, shifts, readings, feedback);
    }

    @Test
    void forecast_unknownEvent_throwsNotFoundWithoutLoadingRegistrations() {
        // Given / Arrange
        when(events.findById("nope")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.forecast("nope"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy sự kiện", ex.getDetail());
        verify(attendees, never()).findCreatedAtByEventId(anyString());
    }

    @Test
    void recommendations_negativeLimit_throwsValidationBeforeAnyQuery() {
        // Given / Arrange
        final int limit = -1;

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.recommendations("att-demo", limit));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Giới hạn không được âm", ex.getDetail());
        verify(attendees, never()).findById(anyString());
    }

    @Test
    void recommendations_unknownAttendee_throwsNotFoundWithoutLoadingSessions() {
        // Given / Arrange
        when(attendees.findById("nope")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.recommendations("nope", null));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy người tham dự", ex.getDetail());
        verify(sessions, never()).findRows(any(), any());
    }

    @Test
    void staffing_eventWithoutZones_returnsEmptyWithoutReadingShifts() {
        // Given / Arrange
        when(zones.findByEventIdOrderByIdAsc("e-x")).thenReturn(Collections.emptyList());

        // When / Act
        final var out = service.staffing("e-x");

        // Then / Assert
        assertTrue(out.isEmpty());
        verify(shifts, never()).findRows(any(), any(), any());
        verify(readings, never()).findLatestPeoplePerZone(anyString());
    }

    @Test
    void feedbackSummary_noFeedback_returnsPlaceholder() {
        // Given / Arrange
        when(feedback.findRows("e2", null)).thenReturn(List.of());

        // When / Act
        final FeedbackSummaryResponse summary = service.feedbackSummary("e2");

        // Then / Assert
        assertEquals("Chưa có phản hồi nào để tổng hợp.", summary.summary());
        assertTrue(summary.topics().isEmpty());
    }
}
