package vn.nhom10.smartevent.feedback;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.attendee.AttendeeRepository;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.feedback.dto.FeedbackRequest;
import vn.nhom10.smartevent.feedback.dto.FeedbackResponse;
import vn.nhom10.smartevent.feedback.dto.SessionRatingDto;
import vn.nhom10.smartevent.program.SessionRepository;

@ExtendWith(MockitoExtension.class)
class FeedbackServiceTest {

    private static final Instant NOW = Instant.parse("2027-03-05T04:00:00Z");
    private static final String ACTOR = "u-attendee";
    private static final String ATTENDEE = "att-demo";

    @Mock
    private FeedbackRepository feedback;

    @Mock
    private EventRepository events;

    @Mock
    private AttendeeRepository attendees;

    @Mock
    private SessionRepository sessions;

    @Mock
    private AuditService audit;

    @Mock
    private IdGenerator ids;

    private FeedbackService service;

    @BeforeEach
    void setUp() {
        service = new FeedbackService(
                feedback, events, attendees, sessions, audit, ids, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private static FeedbackRequest request(List<SessionRatingDto> ratings) {
        return new FeedbackRequest("e1", "someone-else", 9, 5, null, ratings);
    }

    private void assertNothingWritten() {
        verify(feedback, never()).save(any(Feedback.class));
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void submit_unknownEvent_throwsNotFoundFirst() {
        // Given / Arrange
        when(events.existsById("e1")).thenReturn(false);

        // When / Act
        final ApiException ex =
                assertThrows(ApiException.class, () -> service.submit(request(List.of()), ATTENDEE, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy sự kiện", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void submit_attendeeNotRegisteredForTheEvent_throwsNotFound() {
        // Given / Arrange
        when(events.existsById("e1")).thenReturn(true);
        when(attendees.existsByIdAndEventId(ATTENDEE, "e1")).thenReturn(false);

        // When / Act
        final ApiException ex =
                assertThrows(ApiException.class, () -> service.submit(request(List.of()), ATTENDEE, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy người tham dự", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void submit_sessionOfAnotherEvent_throwsValidationAndWritesNothing() {
        // Given / Arrange
        when(events.existsById("e1")).thenReturn(true);
        when(attendees.existsByIdAndEventId(ATTENDEE, "e1")).thenReturn(true);
        when(sessions.countByIdInAndEventId(List.of("ses-e1-01", "ses-e2-01"), "e1"))
                .thenReturn(1L);
        final FeedbackRequest request =
                request(List.of(new SessionRatingDto("ses-e1-01", 4), new SessionRatingDto("ses-e2-01", 3)));

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.submit(request, ATTENDEE, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Phiên không thuộc sự kiện này", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void submit_sameSessionRatedTwice_throwsValidationAndWritesNothing() {
        // Given / Arrange
        when(events.existsById("e1")).thenReturn(true);
        when(attendees.existsByIdAndEventId(ATTENDEE, "e1")).thenReturn(true);
        final FeedbackRequest request =
                request(List.of(new SessionRatingDto("ses-e1-01", 4), new SessionRatingDto("ses-e1-01", 3)));

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.submit(request, ATTENDEE, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Mỗi phiên chỉ được đánh giá một lần", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void submit_valid_usesTheTokenAttendeeStoresEmptyCommentAndAudits() {
        // Given / Arrange
        when(events.existsById("e1")).thenReturn(true);
        when(attendees.existsByIdAndEventId(ATTENDEE, "e1")).thenReturn(true);
        when(sessions.countByIdInAndEventId(any(Collection.class), eq("e1"))).thenReturn(1L);
        when(ids.next("fb")).thenReturn("fb-1");
        when(feedback.save(any(Feedback.class))).thenAnswer(call -> call.getArgument(0));

        // When / Act
        final FeedbackResponse response =
                service.submit(request(List.of(new SessionRatingDto("ses-e1-01", 4))), ATTENDEE, ACTOR);

        // Then / Assert
        assertEquals(ATTENDEE, response.attendeeId());
        assertEquals("", response.comment());
        assertEquals(NOW, response.createdAt());
        verify(audit).record(ACTOR, AuditActions.FEEDBACK_SUBMIT, "e1");
    }
}
