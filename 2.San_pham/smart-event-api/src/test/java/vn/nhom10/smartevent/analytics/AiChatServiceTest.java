package vn.nhom10.smartevent.analytics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.attendee.AttendeeRepository;
import vn.nhom10.smartevent.budget.BudgetItemRepository;
import vn.nhom10.smartevent.budget.IncomeRepository;
import vn.nhom10.smartevent.checkin.CheckInRepository;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.event.Event;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.program.RoomRepository;
import vn.nhom10.smartevent.program.SessionRepository;
import vn.nhom10.smartevent.ticketing.TicketRepository;
import vn.nhom10.smartevent.ticketing.TicketStatus;

@ExtendWith(MockitoExtension.class)
class AiChatServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-23T10:00:00Z");

    @Mock
    private EventRepository events;

    @Mock
    private AttendeeRepository attendees;

    @Mock
    private CheckInRepository checkIns;

    @Mock
    private TicketRepository tickets;

    @Mock
    private IncomeRepository incomes;

    @Mock
    private BudgetItemRepository budgetItems;

    @Mock
    private SessionRepository sessions;

    @Mock
    private RoomRepository rooms;

    private AiChatService service;

    @BeforeEach
    void setUp() {
        service = new AiChatService(
                events,
                attendees,
                checkIns,
                tickets,
                incomes,
                budgetItems,
                sessions,
                rooms,
                Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private void eventExists() {
        final Event event = mock(Event.class);
        when(events.findById("e1")).thenReturn(Optional.of(event));
    }

    @Test
    void answer_unknownEvent_throwsNotFoundBeforeReadingData() {
        // Given / Arrange
        when(events.findById("nope")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.answer("nope", "doanh thu"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy sự kiện", ex.getDetail());
        verify(incomes, never()).findRows(any(), any());
    }

    @Test
    void answer_checkInQuestionMentioningPeople_countsCheckInsNotAttendees() {
        // Given / Arrange
        eventExists();
        when(checkIns.countByEventId("e1")).thenReturn(1L);
        when(tickets.countByEventIdAndStatusNot("e1", TicketStatus.CANCELLED)).thenReturn(3L);

        // When / Act
        final String answer = service.answer("e1", "Có bao nhiêu người đã check-in?");

        // Then / Assert
        assertEquals("Đã check-in 1/3 vé (33%).", answer);
        verify(attendees, never()).countByEventId(anyString());
    }

    @Test
    void answer_nextSessionWhenNoneLeft_saysSo() {
        // Given / Arrange
        eventExists();
        when(sessions.findFirstByEventIdAndStartAtAfterOrderByStartAtAscIdAsc("e1", NOW))
                .thenReturn(Optional.empty());

        // When / Act
        final String answer = service.answer("e1", "Phiên tiếp theo là gì?");

        // Then / Assert
        assertEquals("Không còn phiên nào sắp diễn ra.", answer);
        verifyNoInteractions(rooms);
    }

    @Test
    void answer_unknownQuestion_readsNoData() {
        // Given / Arrange
        eventExists();

        // When / Act
        final String answer = service.answer("e1", "xyz");

        // Then / Assert
        assertTrue(answer.startsWith("Mình chưa hiểu câu hỏi."));
        verifyNoInteractions(attendees, checkIns, tickets, incomes, budgetItems, sessions, rooms);
    }
}
