package vn.nhom10.smartevent.ticketing.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Arrays;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import vn.nhom10.smartevent.ticketing.TicketStatus;

class CheckInValidatorTest {

    private static TicketView ticket(String eventId, TicketStatus status) {
        return new TicketView("t1", "VTS-0001", eventId, status);
    }

    @Test
    void validate_validTicketWithPaddingAndOtherCase_isOk() {
        // Given / Arrange
        final TicketView ticket = ticket("e1", TicketStatus.VALID);

        // When / Act
        final CheckInResult result = CheckInValidator.validate("  vts-0001 ", "e1", Optional.of(ticket));

        // Then / Assert
        assertTrue(result.ok());
        assertNull(result.reason());
        assertSame(ticket, result.ticket());
    }

    @Test
    void validate_usedTicket_isAlreadyUsed() {
        // Given / Arrange
        final TicketView ticket = ticket("e1", TicketStatus.USED);

        // When / Act
        final CheckInResult result = CheckInValidator.validate("VTS-0001", "e1", Optional.of(ticket));

        // Then / Assert
        assertFalse(result.ok());
        assertEquals(CheckInReason.ALREADY_USED, result.reason());
        assertSame(ticket, result.ticket());
    }

    @Test
    void validate_ticketOfOtherEvent_isWrongEvent() {
        // Given / Arrange
        final TicketView ticket = ticket("e2", TicketStatus.VALID);

        // When / Act
        final CheckInResult result = CheckInValidator.validate("VTS-0001", "e1", Optional.of(ticket));

        // Then / Assert
        assertEquals(CheckInReason.WRONG_EVENT, result.reason());
        assertSame(ticket, result.ticket());
    }

    @Test
    void validate_blankOrEmptyCode_isEmptyWithoutTicket() {
        // Given / Arrange
        final Optional<TicketView> ticket = Optional.of(ticket("e1", TicketStatus.VALID));

        // When / Act
        final CheckInResult blank = CheckInValidator.validate("   ", "e1", ticket);
        final CheckInResult empty = CheckInValidator.validate("", "e1", ticket);

        // Then / Assert
        assertEquals(CheckInReason.EMPTY, blank.reason());
        assertNull(blank.ticket());
        assertEquals(CheckInReason.EMPTY, empty.reason());
        assertFalse(empty.ok());
    }

    @Test
    void validate_noTicketFound_isNotFound() {
        // Given / Arrange
        final Optional<TicketView> none = Optional.empty();

        // When / Act
        final CheckInResult result = CheckInValidator.validate("https://abc", "e1", none);

        // Then / Assert
        assertEquals(CheckInReason.NOT_FOUND, result.reason());
        assertNull(result.ticket());
    }

    @Test
    void validate_cancelledTicket_isCancelled() {
        // Given / Arrange
        final TicketView ticket = ticket("e1", TicketStatus.CANCELLED);

        // When / Act
        final CheckInResult result = CheckInValidator.validate("VTS-0001", "e1", Optional.of(ticket));

        // Then / Assert
        assertEquals(CheckInReason.CANCELLED, result.reason());
        assertSame(ticket, result.ticket());
    }

    @Test
    void validate_otherEventAndCancelled_wrongEventWins() {
        // Given / Arrange
        final TicketView ticket = ticket("e2", TicketStatus.CANCELLED);

        // When / Act
        final CheckInResult result = CheckInValidator.validate("VTS-0001", "e1", Optional.of(ticket));

        // Then / Assert
        assertEquals(CheckInReason.WRONG_EVENT, result.reason());
    }

    @Test
    void reasonCodes_matchFrontendCodesAndLabels() {
        // Given / Arrange
        final CheckInReason[] reasons = CheckInReason.values();

        // When / Act
        final String codes =
                String.join(",", Arrays.stream(reasons).map(CheckInReason::code).toList());

        // Then / Assert
        assertEquals("empty,not_found,wrong_event,cancelled,already_used", codes);
        assertEquals("Vé đã được check-in", CheckInReason.ALREADY_USED.label());
        assertEquals("Chưa nhập mã vé", CheckInReason.EMPTY.label());
        assertEquals("Không tìm thấy vé", CheckInReason.NOT_FOUND.label());
        assertEquals("Vé không thuộc sự kiện này", CheckInReason.WRONG_EVENT.label());
        assertEquals("Vé đã bị hủy", CheckInReason.CANCELLED.label());
    }

    @Test
    void checkInRate_zeroTotal_isZero() {
        // Given / Arrange
        final long total = 0;

        // When / Act
        final double rate = CheckInValidator.checkInRate(0, total);

        // Then / Assert
        assertEquals(0d, rate);
    }

    @Test
    void checkInRate_half_isFifty() {
        // Given / Arrange
        final long checkedIn = 150;

        // When / Act
        final double rate = CheckInValidator.checkInRate(checkedIn, 300);

        // Then / Assert
        assertEquals(50d, rate);
    }
}
