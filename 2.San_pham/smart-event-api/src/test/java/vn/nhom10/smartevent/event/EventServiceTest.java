package vn.nhom10.smartevent.event;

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
import vn.nhom10.smartevent.event.dto.EventCreateRequest;
import vn.nhom10.smartevent.event.dto.EventResponse;

@ExtendWith(MockitoExtension.class)
class EventServiceTest {

    private static final Instant START = Instant.parse("2031-06-10T01:00:00Z");
    private static final Instant END = Instant.parse("2031-06-10T09:00:00Z");

    @Mock
    private EventRepository events;

    @Mock
    private AuditService audit;

    @Mock
    private IdGenerator ids;

    private EventService service;

    @BeforeEach
    void setUp() {
        service = new EventService(events, audit, ids);
    }

    private static EventCreateRequest request(String name, Instant startAt, Instant endAt, EventStatus status) {
        return new EventCreateRequest(name, "HN", startAt, endAt, 50, status, null);
    }

    @Test
    void create_endBeforeStart_throwsValidationAndSavesNothing() {
        // Given / Arrange
        final EventCreateRequest request = request("Hội thảo", END, START, null);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.create(request, "u-organizer"));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Thời gian kết thúc phải sau thời gian bắt đầu", ex.getDetail());
        verify(events, never()).save(any(Event.class));
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void create_endEqualsStart_throwsValidationAndSavesNothing() {
        // Given / Arrange
        final EventCreateRequest request = request("Hội thảo", START, START, null);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.create(request, "u-organizer"));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        verify(events, never()).save(any(Event.class));
    }

    @Test
    void create_withoutStatus_defaultsToDraftWithUniqueSlugAndAudits() {
        // Given / Arrange
        final EventCreateRequest request = request("Hội thảo Mới", START, END, null);
        when(ids.next("e")).thenReturn("e-new");
        when(events.findSlugsWithBase("hoi-thao-moi")).thenReturn(List.of("hoi-thao-moi"));
        when(events.save(any(Event.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When / Act
        final EventResponse created = service.create(request, "u-organizer");

        // Then / Assert
        assertEquals("e-new", created.id());
        assertEquals("hoi-thao-moi-2", created.slug());
        assertEquals(EventStatus.DRAFT, created.status());
        assertEquals(START, created.startAt());
        assertEquals(50, created.capacity());
        verify(audit).record("u-organizer", AuditActions.EVENT_CREATE, "Hội thảo Mới");
    }

    @Test
    void create_withStatus_keepsRequestedStatus() {
        // Given / Arrange
        final EventCreateRequest request = request("Hội thảo", START, END, EventStatus.PUBLISHED);
        when(ids.next("e")).thenReturn("e-new");
        when(events.findSlugsWithBase("hoi-thao")).thenReturn(List.of());
        when(events.save(any(Event.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When / Act
        final EventResponse created = service.create(request, "u-organizer");

        // Then / Assert
        assertEquals(EventStatus.PUBLISHED, created.status());
        assertEquals("hoi-thao", created.slug());
    }

    @Test
    void get_unknownId_throwsNotFoundWithVietnameseLabel() {
        // Given / Arrange
        when(events.findById("nope")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.get("nope"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy sự kiện", ex.getDetail());
    }
}
