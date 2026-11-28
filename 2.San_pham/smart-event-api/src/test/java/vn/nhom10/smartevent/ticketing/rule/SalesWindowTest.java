package vn.nhom10.smartevent.ticketing.rule;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Instant;
import org.junit.jupiter.api.Test;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.ticketing.TicketType;

class SalesWindowTest {

    private static final Instant START = Instant.parse("2026-11-01T00:00:00Z");
    private static final Instant END = Instant.parse("2026-11-30T00:00:00Z");
    private static final TicketType TYPE = new TicketType("tt1", "e1", "Standard", 1_000_000, 100, 10, START, END);

    @Test
    void check_beforeStart_throwsNotYetOpen() {
        // Given / Arrange
        final Instant now = START.minusSeconds(1);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> SalesWindow.check(TYPE, now));

        // Then / Assert
        assertEquals(ErrorCode.CONFLICT, ex.getCode());
        assertEquals("Chưa mở bán", ex.getDetail());
    }

    @Test
    void check_afterEnd_throwsClosed() {
        // Given / Arrange
        final Instant now = END.plusSeconds(1);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> SalesWindow.check(TYPE, now));

        // Then / Assert
        assertEquals(ErrorCode.CONFLICT, ex.getCode());
        assertEquals("Đã đóng bán", ex.getDetail());
    }

    @Test
    void check_atBothBoundaries_isOpen() {
        // Given / Arrange: the mock only rejects now < start and now > end

        // When / Act / Then / Assert
        assertDoesNotThrow(() -> SalesWindow.check(TYPE, START));
        assertDoesNotThrow(() -> SalesWindow.check(TYPE, END));
    }

    @Test
    void checkStock_overQuota_throwsSoldOut() {
        // Given / Arrange
        final int quota = 100;
        final int sold = 99;

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> SalesWindow.checkStock(quota, sold, 2));

        // Then / Assert
        assertEquals(ErrorCode.CONFLICT, ex.getCode());
        assertEquals("Hết vé", ex.getDetail());
    }

    @Test
    void checkStock_exactlyQuota_isAllowed() {
        // Given / Arrange
        final int quota = 100;

        // When / Act / Then / Assert
        assertDoesNotThrow(() -> SalesWindow.checkStock(quota, 98, 2));
    }
}
