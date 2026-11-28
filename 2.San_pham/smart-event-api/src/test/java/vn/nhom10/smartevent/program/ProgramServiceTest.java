package vn.nhom10.smartevent.program;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.program.dto.SessionResponse;
import vn.nhom10.smartevent.program.dto.SessionUpsertRequest;

@ExtendWith(MockitoExtension.class)
class ProgramServiceTest {

    private static final Instant START = Instant.parse("2027-03-05T02:00:00Z");
    private static final Instant END = Instant.parse("2027-03-05T03:00:00Z");

    @Mock
    private SessionRepository sessions;

    @Mock
    private RoomRepository rooms;

    @Mock
    private SpeakerRepository speakers;

    @Mock
    private AuditService audit;

    @Mock
    private IdGenerator ids;

    private ProgramService service;

    @BeforeEach
    void setUp() {
        service = new ProgramService(sessions, rooms, speakers, audit, ids);
    }

    private static SessionUpsertRequest request(String id, Instant startAt, Instant endAt, List<String> speakerIds) {
        return new SessionUpsertRequest(id, "e1", "r-e1-01", "Phiên mới", "AI", startAt, endAt, speakerIds);
    }

    @Test
    void upsertSession_endNotAfterStart_throwsValidationAndSavesNothing() {
        // Given / Arrange
        final SessionUpsertRequest request = request(null, END, START, List.of());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.upsertSession(request, "u-organizer"));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Giờ kết thúc phải sau giờ bắt đầu", ex.getDetail());
        verify(sessions, never()).save(any(Session.class));
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void upsertSession_roomOfAnotherEvent_throwsValidationAndSavesNothing() {
        // Given / Arrange
        final SessionUpsertRequest request = request(null, START, END, List.of());
        when(rooms.existsByIdAndEventId("r-e1-01", "e1")).thenReturn(false);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.upsertSession(request, "u-organizer"));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Phòng không thuộc sự kiện này", ex.getDetail());
        verify(sessions, never()).save(any(Session.class));
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void upsertSession_unknownSpeaker_throwsValidationAndSavesNothing() {
        // Given / Arrange
        final SessionUpsertRequest request = request(null, START, END, List.of("spk-e1-01", "spk-ghost"));
        when(rooms.existsByIdAndEventId("r-e1-01", "e1")).thenReturn(true);
        when(speakers.findExistingIds(Set.of("spk-e1-01", "spk-ghost"))).thenReturn(List.of("spk-e1-01"));

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.upsertSession(request, "u-organizer"));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Diễn giả không tồn tại", ex.getDetail());
        verify(sessions, never()).save(any(Session.class));
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void upsertSession_unknownIdToUpdate_throwsNotFoundAndSavesNothing() {
        // Given / Arrange
        final SessionUpsertRequest request = request("ses-ghost", START, END, List.of());
        when(rooms.existsByIdAndEventId("r-e1-01", "e1")).thenReturn(true);
        when(sessions.findById("ses-ghost")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.upsertSession(request, "u-organizer"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy phiên", ex.getDetail());
        verify(sessions, never()).save(any(Session.class));
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void upsertSession_withoutId_createsWithGeneratedIdAndAuditsCreate() {
        // Given / Arrange
        final SessionUpsertRequest request = request(null, START, END, List.of("spk-e1-01"));
        when(rooms.existsByIdAndEventId("r-e1-01", "e1")).thenReturn(true);
        when(speakers.findExistingIds(Set.of("spk-e1-01"))).thenReturn(List.of("spk-e1-01"));
        when(ids.next("ses")).thenReturn("ses-new");
        when(sessions.save(any(Session.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When / Act
        final SessionResponse created = service.upsertSession(request, "u-organizer");

        // Then / Assert
        assertEquals("ses-new", created.id());
        assertEquals(List.of("spk-e1-01"), created.speakerIds());
        verify(audit).record("u-organizer", AuditActions.SESSION_CREATE, "Phiên mới");
    }

    @Test
    void upsertSession_withId_replacesFieldsAndAuditsUpdate() {
        // Given / Arrange
        final Session existing =
                new Session("ses-e1-01", "e1", "r-e1-02", "Cũ", "Cloud", START, END, List.of("spk-e1-02"));
        final SessionUpsertRequest request = request("ses-e1-01", START, END, List.of());
        when(rooms.existsByIdAndEventId("r-e1-01", "e1")).thenReturn(true);
        when(sessions.findById("ses-e1-01")).thenReturn(Optional.of(existing));

        // When / Act
        final SessionResponse updated = service.upsertSession(request, "u-organizer");

        // Then / Assert
        assertEquals("ses-e1-01", updated.id());
        assertEquals("r-e1-01", updated.roomId());
        assertEquals("Phiên mới", updated.title());
        assertEquals(List.of(), updated.speakerIds());
        verify(audit).record("u-organizer", AuditActions.SESSION_UPDATE, "ses-e1-01");
    }
}
