package vn.nhom10.smartevent.ticketing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.attendee.AttendeeRepository;
import vn.nhom10.smartevent.budget.Income;
import vn.nhom10.smartevent.budget.IncomeRepository;
import vn.nhom10.smartevent.budget.IncomeSource;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.ticketing.dto.PurchaseItem;
import vn.nhom10.smartevent.ticketing.dto.PurchaseRequest;
import vn.nhom10.smartevent.ticketing.dto.PurchaseResponse;

@ExtendWith(MockitoExtension.class)
class PurchaseServiceTest {

    private static final Instant NOW = Instant.parse("2027-03-05T04:00:00Z");
    private static final String ACTOR = "u-organizer";

    @Mock
    private EventRepository events;

    @Mock
    private AttendeeRepository attendees;

    @Mock
    private TicketTypeRepository ticketTypes;

    @Mock
    private DiscountCodeRepository discountCodes;

    @Mock
    private PurchaseOrderRepository orders;

    @Mock
    private TicketIssuer issuer;

    @Mock
    private IncomeRepository incomes;

    @Mock
    private AuditService audit;

    @Mock
    private IdGenerator ids;

    private PurchaseService service;

    @BeforeEach
    void setUp() {
        service = new PurchaseService(
                events,
                attendees,
                ticketTypes,
                discountCodes,
                orders,
                incomes,
                issuer,
                audit,
                ids,
                Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private static TicketType type(String id, String eventId, int quota, int sold, Instant start, Instant end) {
        return new TicketType(id, eventId, "Standard", 1_000_000L, quota, sold, start, end);
    }

    private static TicketType onSale(String id, int quota, int sold) {
        return type(id, "e1", quota, sold, NOW.minusSeconds(3600), NOW.plusSeconds(3600));
    }

    private static PurchaseRequest request(List<PurchaseItem> items, String discountCode) {
        return new PurchaseRequest("e1", "att-demo", items, discountCode);
    }

    private void givenEventAndAttendee() {
        when(events.existsById("e1")).thenReturn(true);
        when(attendees.existsByIdAndEventId("att-demo", "e1")).thenReturn(true);
    }

    private void assertNothingWritten() {
        verify(orders, never()).save(any(PurchaseOrder.class));
        verify(issuer, never()).issue(anyString(), anyString(), anyString(), anyList());
        verify(incomes, never()).save(any(Income.class));
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void purchase_emptyItems_throwsValidationBeforeAnyLock() {
        // Given / Arrange
        final PurchaseRequest request = request(Collections.emptyList(), null);
        givenEventAndAttendee();

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.purchase(request, ACTOR, null));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Số lượng vé không hợp lệ", ex.getDetail());
        verify(ticketTypes, never()).findAllForUpdateByIdIn(any());
        assertNothingWritten();
    }

    @Test
    void purchase_zeroQuantity_throwsValidation() {
        // Given / Arrange
        final PurchaseRequest request = request(List.of(new PurchaseItem("tt-1", 0)), null);
        givenEventAndAttendee();

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.purchase(request, ACTOR, null));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Số lượng vé không hợp lệ", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void purchase_unknownEventWithEmptyItems_throwsNotFoundFirstLikeTheMock() {
        // Given / Arrange
        final PurchaseRequest request = request(Collections.emptyList(), null);
        when(events.existsById("e1")).thenReturn(false);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.purchase(request, ACTOR, null));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy sự kiện", ex.getDetail());
        verify(attendees, never()).existsByIdAndEventId(anyString(), anyString());
        assertNothingWritten();
    }

    @Test
    void purchase_attendeeBuyingForSomeoneElse_throwsForbidden() {
        // Given / Arrange
        final PurchaseRequest request = request(List.of(new PurchaseItem("tt-1", 1)), null);

        // When / Act
        final ApiException ex =
                assertThrows(ApiException.class, () -> service.purchase(request, "u-attendee", "att-other"));

        // Then / Assert
        assertEquals(ErrorCode.FORBIDDEN, ex.getCode());
        verify(events, never()).existsById(anyString());
        assertNothingWritten();
    }

    @Test
    void purchase_attendeeOfAnotherEvent_throwsNotFound() {
        // Given / Arrange
        final PurchaseRequest request = request(List.of(new PurchaseItem("tt-1", 1)), null);
        when(events.existsById("e1")).thenReturn(true);
        when(attendees.existsByIdAndEventId("att-demo", "e1")).thenReturn(false);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.purchase(request, ACTOR, null));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy người tham dự", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void purchase_ticketTypeOfAnotherEvent_throwsNotFound() {
        // Given / Arrange
        final PurchaseRequest request = request(List.of(new PurchaseItem("tt-x", 1)), null);
        givenEventAndAttendee();
        when(ticketTypes.findAllForUpdateByIdIn(List.of("tt-x")))
                .thenReturn(List.of(type("tt-x", "e2", 10, 0, NOW, NOW)));

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.purchase(request, ACTOR, null));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy loại vé", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void purchase_salesNotStarted_throwsConflict() {
        // Given / Arrange
        final PurchaseRequest request = request(List.of(new PurchaseItem("tt-1", 1)), null);
        givenEventAndAttendee();
        when(ticketTypes.findAllForUpdateByIdIn(List.of("tt-1")))
                .thenReturn(List.of(type("tt-1", "e1", 10, 0, NOW.plusSeconds(60), NOW.plusSeconds(3600))));

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.purchase(request, ACTOR, null));

        // Then / Assert
        assertEquals(ErrorCode.CONFLICT, ex.getCode());
        assertEquals("Chưa mở bán", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void purchase_twoLinesOfOneTypeExceedingQuotaTogether_throwsSoldOutAndKeepsSold() {
        // Given / Arrange
        final TicketType type = onSale("tt-1", 10, 7);
        final PurchaseRequest request =
                request(List.of(new PurchaseItem("tt-1", 2), new PurchaseItem("tt-1", 2)), null);
        givenEventAndAttendee();
        when(ticketTypes.findAllForUpdateByIdIn(List.of("tt-1"))).thenReturn(List.of(type));

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.purchase(request, ACTOR, null));

        // Then / Assert
        assertEquals(ErrorCode.CONFLICT, ex.getCode());
        assertEquals("Hết vé", ex.getDetail());
        assertEquals(7, type.getSold());
        verify(discountCodes, never()).findAllForUpdateByEventIdAndLowerCode(anyString(), anyString());
        assertNothingWritten();
    }

    @Test
    void purchase_unknownDiscountCode_throwsValidationAndKeepsSold() {
        // Given / Arrange
        final TicketType type = onSale("tt-1", 10, 0);
        final PurchaseRequest request = request(List.of(new PurchaseItem("tt-1", 1)), " nope ");
        givenEventAndAttendee();
        when(ticketTypes.findAllForUpdateByIdIn(List.of("tt-1"))).thenReturn(List.of(type));
        when(discountCodes.findAllForUpdateByEventIdAndLowerCode("e1", "nope")).thenReturn(Collections.emptyList());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.purchase(request, ACTOR, null));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Mã giảm giá không hợp lệ", ex.getDetail());
        assertEquals(0, type.getSold());
        assertNothingWritten();
    }

    @Test
    void purchase_withTech20_discountsTotalIncrementsCountersAndRecordsIncomeAndAudit() {
        // Given / Arrange
        final TicketType type = onSale("tt-1", 10, 3);
        final DiscountCode tech20 = new DiscountCode("dc-1", "e1", "TECH20", 20, 100, 22);
        final PurchaseRequest request = request(List.of(new PurchaseItem("tt-1", 2)), "tech20");
        givenEventAndAttendee();
        when(ticketTypes.findAllForUpdateByIdIn(List.of("tt-1"))).thenReturn(List.of(type));
        when(discountCodes.findAllForUpdateByEventIdAndLowerCode("e1", "tech20"))
                .thenReturn(List.of(tech20));
        when(ids.next("ord")).thenReturn("ord-1");
        when(ids.next("inc")).thenReturn("inc-1");
        when(orders.save(any(PurchaseOrder.class))).thenAnswer(inv -> inv.getArgument(0));
        final List<Ticket> issued = List.of(
                new Ticket("tk-1", "VTS-0300", "e1", "tt-1", "att-demo", "ord-1", TicketStatus.VALID, null),
                new Ticket("tk-2", "VTS-0301", "e1", "tt-1", "att-demo", "ord-1", TicketStatus.VALID, null));
        when(issuer.issue(eq("e1"), eq("att-demo"), eq("ord-1"), anyList())).thenReturn(issued);
        final ArgumentCaptor<Income> income = ArgumentCaptor.forClass(Income.class);

        // When / Act
        final PurchaseResponse response = service.purchase(request, ACTOR, null);

        // Then / Assert
        assertEquals(1_600_000L, response.order().total());
        assertEquals("TECH20", response.order().discountCode());
        assertEquals(NOW, response.order().createdAt());
        assertEquals(
                List.of("VTS-0300", "VTS-0301"),
                response.tickets().stream().map(t -> t.code()).toList());
        assertEquals(5, type.getSold());
        assertEquals(23, tech20.getUsed());
        verify(incomes).save(income.capture());
        assertEquals(IncomeSource.TICKET, income.getValue().getSource());
        assertEquals(1_600_000L, income.getValue().getAmount());
        assertEquals("Đơn ord-1", income.getValue().getNote());
        verify(audit).record(ACTOR, "Mua vé", "att-demo");
    }
}
