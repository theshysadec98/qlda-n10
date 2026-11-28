package vn.nhom10.smartevent.checkin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.checkin.dto.CheckInRequest;
import vn.nhom10.smartevent.checkin.dto.CheckInResultResponse;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.staff.StaffRepository;
import vn.nhom10.smartevent.ticketing.Ticket;
import vn.nhom10.smartevent.ticketing.TicketRepository;
import vn.nhom10.smartevent.ticketing.TicketStatus;
import vn.nhom10.smartevent.ticketing.rule.CheckInReason;

@ExtendWith(MockitoExtension.class)
class CheckInServiceTest {

    private static final Instant NOW = Instant.parse("2027-03-05T04:00:00Z");
    private static final String ACTOR = "u-staff";
    private static final String STAFF = "st-e1-01";

    @Mock
    private TicketRepository tickets;

    @Mock
    private CheckInRepository checkIns;

    @Mock
    private StaffRepository staff;

    @Mock
    private AuditService audit;

    @Mock
    private IdGenerator ids;

    private CheckInService service;

    @BeforeEach
    void setUp() {
        service = new CheckInService(tickets, checkIns, staff, audit, ids, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private static CheckInRequest request(String code) {
        return new CheckInRequest(code, "e1", CheckInMethod.QR, "Cổng A", "ignored");
    }

    private static Ticket ticket(String eventId, TicketStatus status) {
        return new Ticket("tk-demo", "VTS-DEMO-01", eventId, "tt-e1-std", "att-demo", "ord-demo", status, null);
    }

    private void assertNothingWritten() {
        verify(checkIns, never()).save(any(CheckIn.class));
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void checkIn_organizerWithUnknownStaffId_recordsNullStaffAndTheActorAsCheckedInBy() {
        // Given / Arrange
        final Ticket valid = ticket("e1", TicketStatus.VALID);
        when(tickets.findForUpdateByCodeIgnoreCase("VTS-DEMO-01")).thenReturn(Optional.of(valid));
        when(staff.existsById("u-organizer")).thenReturn(false);
        when(ids.next("ci")).thenReturn("ci-1");
        when(checkIns.save(any(CheckIn.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When / Act
        final CheckInResultResponse result = service.checkIn(request("VTS-DEMO-01"), "u-organizer", "u-organizer");

        // Then / Assert
        assertTrue(result.ok());
        final ArgumentCaptor<CheckIn> saved = ArgumentCaptor.forClass(CheckIn.class);
        verify(checkIns).save(saved.capture());
        assertNull(saved.getValue().getStaffId());
        assertEquals("u-organizer", saved.getValue().getCheckedInBy());
        assertEquals("u-organizer", result.checkIn().staffId(), "FE shape: staffId falls back to checked_in_by");
    }

    @Test
    void checkIn_blankStaffIdAndRejectedScan_neitherFailsNorLooksUpTheStaff() {
        // Given / Arrange
        when(tickets.findForUpdateByCodeIgnoreCase("abc")).thenReturn(Optional.empty());

        // When / Act
        final CheckInResultResponse result = service.checkIn(request("abc"), " ", ACTOR);

        // Then / Assert
        assertEquals(CheckInReason.NOT_FOUND, result.reason());
        verify(staff, never()).existsById(anyString());
        assertNothingWritten();
    }

    @Test
    void checkIn_blankCode_returnsEmptyWithoutLookup() {
        // Given / Arrange

        // When / Act
        final CheckInResultResponse result = service.checkIn(request("   "), STAFF, ACTOR);

        // Then / Assert
        assertFalse(result.ok());
        assertEquals(CheckInReason.EMPTY, result.reason());
        assertNull(result.ticket());
        verify(tickets, never()).findForUpdateByCodeIgnoreCase(anyString());
        assertNothingWritten();
    }

    @Test
    void checkIn_unknownCode_returnsNotFoundAndWritesNothing() {
        // Given / Arrange
        when(tickets.findForUpdateByCodeIgnoreCase("abc")).thenReturn(Optional.empty());

        // When / Act
        final CheckInResultResponse result = service.checkIn(request("abc"), STAFF, ACTOR);

        // Then / Assert
        assertFalse(result.ok());
        assertEquals(CheckInReason.NOT_FOUND, result.reason());
        assertNull(result.ticket());
        assertNothingWritten();
    }

    @Test
    void checkIn_ticketOfAnotherEvent_returnsWrongEventWithTheTicketUnchanged() {
        // Given / Arrange
        final Ticket other = ticket("e2", TicketStatus.VALID);
        when(tickets.findForUpdateByCodeIgnoreCase("VTS-DEMO-01")).thenReturn(Optional.of(other));

        // When / Act
        final CheckInResultResponse result = service.checkIn(request("VTS-DEMO-01"), STAFF, ACTOR);

        // Then / Assert
        assertEquals(CheckInReason.WRONG_EVENT, result.reason());
        assertEquals("tk-demo", result.ticket().id());
        assertEquals(TicketStatus.VALID, other.getStatus());
        assertNothingWritten();
    }

    @Test
    void checkIn_cancelledTicket_returnsCancelledAndWritesNothing() {
        // Given / Arrange
        when(tickets.findForUpdateByCodeIgnoreCase("VTS-DEMO-01"))
                .thenReturn(Optional.of(ticket("e1", TicketStatus.CANCELLED)));

        // When / Act
        final CheckInResultResponse result = service.checkIn(request("VTS-DEMO-01"), STAFF, ACTOR);

        // Then / Assert
        assertEquals(CheckInReason.CANCELLED, result.reason());
        assertNull(result.checkIn());
        assertNothingWritten();
    }

    @Test
    void checkIn_usedTicket_returnsAlreadyUsedAndWritesNothing() {
        // Given / Arrange
        when(tickets.findForUpdateByCodeIgnoreCase("VTS-DEMO-01"))
                .thenReturn(Optional.of(ticket("e1", TicketStatus.USED)));

        // When / Act
        final CheckInResultResponse result = service.checkIn(request("VTS-DEMO-01"), STAFF, ACTOR);

        // Then / Assert
        assertFalse(result.ok());
        assertEquals(CheckInReason.ALREADY_USED, result.reason());
        assertNothingWritten();
    }

    @Test
    void checkIn_validTicketWithPaddedLowerCaseCode_marksUsedSavesCheckInAndAuditsTheStoredCode() {
        // Given / Arrange
        final Ticket valid = ticket("e1", TicketStatus.VALID);
        when(tickets.findForUpdateByCodeIgnoreCase("vts-demo-01")).thenReturn(Optional.of(valid));
        when(staff.existsById(STAFF)).thenReturn(true);
        when(ids.next("ci")).thenReturn("ci-1");
        when(checkIns.save(any(CheckIn.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When / Act
        final CheckInResultResponse result = service.checkIn(request("  vts-demo-01 "), STAFF, ACTOR);

        // Then / Assert
        assertTrue(result.ok());
        assertNull(result.reason());
        assertEquals(TicketStatus.USED, valid.getStatus());
        assertEquals(TicketStatus.USED, result.ticket().status());
        final ArgumentCaptor<CheckIn> saved = ArgumentCaptor.forClass(CheckIn.class);
        verify(checkIns).save(saved.capture());
        assertEquals("ci-1", saved.getValue().getId());
        assertEquals("tk-demo", saved.getValue().getTicketId());
        assertEquals(STAFF, saved.getValue().getStaffId());
        assertEquals(ACTOR, saved.getValue().getCheckedInBy());
        assertEquals(NOW, saved.getValue().getAt());
        assertEquals("ci-1", result.checkIn().id());
        verify(audit).record(ACTOR, AuditActions.CHECK_IN, "VTS-DEMO-01");
    }

    @Test
    void get_unknownId_throwsNotFound() {
        // Given / Arrange
        when(checkIns.findById("ci-x")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.get("ci-x"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy lượt check-in", ex.getDetail());
    }
}
