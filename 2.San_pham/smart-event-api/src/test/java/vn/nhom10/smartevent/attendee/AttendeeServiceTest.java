package vn.nhom10.smartevent.attendee;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.attendee.dto.AttendeeImportRow;
import vn.nhom10.smartevent.attendee.dto.AttendeeResponse;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.program.SessionRepository;

@ExtendWith(MockitoExtension.class)
class AttendeeServiceTest {

    private static final Instant NOW = Instant.parse("2027-03-05T04:00:00Z");
    private static final String ORGANIZER = "u-organizer";

    @Mock
    private AttendeeRepository attendees;

    @Mock
    private EventRepository events;

    @Mock
    private SessionRepository sessions;

    @Mock
    private AuditService audit;

    @Mock
    private IdGenerator ids;

    private AttendeeService service;

    @BeforeEach
    void setUp() {
        service = new AttendeeService(attendees, events, sessions, audit, ids, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private static Attendee attendee(List<String> schedule) {
        return new Attendee(
                "att-demo",
                "e1",
                "Lê Hoàng Anh",
                "a@example.vn",
                "0912",
                null,
                Segment.STANDARD,
                NOW,
                List.of(),
                schedule);
    }

    @Test
    void importMany_badRows_throwsValidationWithEveryRowAndSavesNothing() {
        // Given / Arrange
        final List<AttendeeImportRow> rows = List.of(
                new AttendeeImportRow("An", "an@example.vn", null, null, null),
                new AttendeeImportRow("", "binh@example.vn", null, null, null),
                new AttendeeImportRow("Chi", "not-an-email", null, null, null));
        when(events.existsById("e1")).thenReturn(true);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.importMany("e1", rows, ORGANIZER));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Dòng 2: họ tên hoặc email không hợp lệ", ex.getDetail());
        assertEquals(
                Map.of(
                        "2", "Dòng 2: họ tên hoặc email không hợp lệ",
                        "3", "Dòng 3: họ tên hoặc email không hợp lệ"),
                ex.getErrors());
        verify(attendees, never()).saveAll(anyList());
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void importMany_unknownEvent_throwsNotFoundAndSavesNothing() {
        // Given / Arrange
        final List<AttendeeImportRow> rows = List.of(new AttendeeImportRow("An", "an@example.vn", null, null, null));
        when(events.existsById("e-x")).thenReturn(false);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.importMany("e-x", rows, ORGANIZER));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy sự kiện", ex.getDetail());
        verify(attendees, never()).saveAll(anyList());
    }

    @Test
    void importMany_validRows_appliesMockDefaultsAndAudits() {
        // Given / Arrange
        final List<AttendeeImportRow> rows = List.of(
                new AttendeeImportRow("An", "an@example.vn", null, "", null),
                new AttendeeImportRow("Bình", "binh@example.vn", "0901", "ACME", Segment.VIP));
        when(events.existsById("e1")).thenReturn(true);
        when(ids.next("att")).thenReturn("att-a", "att-b");
        when(attendees.saveAll(anyList())).thenAnswer(inv -> new ArrayList<>(inv.getArgument(0)));

        // When / Act
        final List<AttendeeResponse> created = service.importMany("e1", rows, ORGANIZER);

        // Then / Assert
        assertEquals(2, created.size());
        final AttendeeResponse first = created.get(0);
        assertEquals("att-a", first.id());
        assertEquals("", first.phone());
        assertNull(first.company());
        assertEquals(Segment.STANDARD, first.segment());
        assertEquals(NOW, first.createdAt());
        assertTrue(first.interests().isEmpty());
        assertTrue(first.scheduleSessionIds().isEmpty());
        assertEquals(Segment.VIP, created.get(1).segment());
        assertEquals("ACME", created.get(1).company());
        verify(audit).record(ORGANIZER, "Nhập người tham dự", "e1");
    }

    @Test
    void toggleSchedule_attendeeTogglingSomeoneElse_throwsForbiddenWithoutLookup() {
        // Given / Arrange
        final String own = "att-demo";

        // When / Act
        final ApiException ex =
                assertThrows(ApiException.class, () -> service.toggleSchedule("att-other", "ses-1", "u-attendee", own));

        // Then / Assert
        assertEquals(ErrorCode.FORBIDDEN, ex.getCode());
        verify(attendees, never()).findById(anyString());
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void toggleSchedule_unknownSession_throwsNotFoundAndLeavesSchedule() {
        // Given / Arrange
        final Attendee attendee = attendee(List.of("ses-1"));
        when(attendees.findById("att-demo")).thenReturn(Optional.of(attendee));
        when(sessions.existsByIdAndEventId("ses-x", "e1")).thenReturn(false);

        // When / Act
        final ApiException ex = assertThrows(
                ApiException.class, () -> service.toggleSchedule("att-demo", "ses-x", "u-attendee", "att-demo"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy phiên", ex.getDetail());
        assertEquals(List.of("ses-1"), attendee.getScheduleSessionIds());
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void toggleSchedule_sessionOfAnotherEvent_throwsNotFoundAndLeavesSchedule() {
        // Given / Arrange
        final Attendee attendee = attendee(List.of("ses-1"));
        when(attendees.findById("att-demo")).thenReturn(Optional.of(attendee));
        when(sessions.existsByIdAndEventId("ses-e2", "e1")).thenReturn(false);

        // When / Act
        final ApiException ex = assertThrows(
                ApiException.class, () -> service.toggleSchedule("att-demo", "ses-e2", "u-attendee", "att-demo"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy phiên", ex.getDetail());
        assertEquals(List.of("ses-1"), attendee.getScheduleSessionIds());
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void toggleSchedule_scheduledSession_removesItAndAudits() {
        // Given / Arrange
        when(attendees.findById("att-demo")).thenReturn(Optional.of(attendee(List.of("ses-1", "ses-2"))));
        when(sessions.existsByIdAndEventId("ses-1", "e1")).thenReturn(true);

        // When / Act
        final AttendeeResponse response = service.toggleSchedule("att-demo", "ses-1", ORGANIZER, null);

        // Then / Assert
        assertEquals(List.of("ses-2"), response.scheduleSessionIds());
        verify(audit).record(ORGANIZER, "Cập nhật lịch cá nhân", "ses-1");
    }

    @Test
    void get_attendeeAskingForAnotherAttendee_throwsNotFoundWithoutQuery() {
        // Given / Arrange
        final String scope = "att-demo";

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.get("att-other", scope));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy người tham dự", ex.getDetail());
        verify(attendees, never()).findById(anyString());
    }
}
