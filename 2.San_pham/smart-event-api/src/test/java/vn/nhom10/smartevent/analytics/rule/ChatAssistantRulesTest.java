package vn.nhom10.smartevent.analytics.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** {@link ChatIntent} detection and {@link ChatAnswers} wording (FE {@code chat} in {@code ai.ts}). */
class ChatAssistantRulesTest {

    @ParameterizedTest
    @CsvSource({
        "'Có bao nhiêu người đã check-in?', CHECK_IN",
        "'Tình hình điểm danh', CHECK_IN",
        "'checkin xong chưa', CHECK_IN",
        "'Có bao nhiêu người tham dự?', PEOPLE",
        "'so nguoi dang ky', PEOPLE",
        "'doanh thu', REVENUE",
        "'Tổng thu là bao nhiêu', REVENUE",
        "'NGÂN SÁCH đã dùng?', BUDGET",
        "'Phiên kế tiếp là gì?', NEXT_SESSION",
        "'phien sap toi', NEXT_SESSION",
        "'Thời tiết hôm nay?', UNKNOWN",
        "'', UNKNOWN"
    })
    void detect_matchesFoldedKeywordsInFePriorityOrder(String question, ChatIntent expected) {
        // Given / Arrange
        final String q = question;

        // When / Act
        final ChatIntent intent = ChatIntent.detect(q);

        // Then / Assert
        assertEquals(expected, intent);
    }

    @Test
    void checkIn_roundsRateAndHandlesNoTickets() {
        // Given / Arrange
        final long checkedIn = 119;

        // When / Act
        final String answer = ChatAnswers.checkIn(checkedIn, 294);
        final String none = ChatAnswers.checkIn(0, 0);

        // Then / Assert
        assertEquals("Đã check-in 119/294 vé (40%).", answer);
        assertEquals("Đã check-in 0/0 vé (0%).", none);
    }

    @Test
    void people_namesTheEvent() {
        // Given / Arrange
        final String event = "Vietnam Tech Summit 2026";

        // When / Act
        final String answer = ChatAnswers.people(event, 300);

        // Then / Assert
        assertEquals("Vietnam Tech Summit 2026 hiện có 300 người đăng ký tham dự.", answer);
    }

    @Test
    void revenue_listsOtherOnlyWhenPositive() {
        // Given / Arrange
        final String event = "E";

        // When / Act
        final String withOther = ChatAnswers.revenue(event, 370_444_000L, 750_000_000L, 120_000_000L);
        final String withoutOther = ChatAnswers.revenue(event, 1_000L, 0L, 0L);

        // Then / Assert
        assertEquals(
                "Tổng thu hiện tại của E là 1.240.444.000 ₫ (vé: 370.444.000 ₫, tài trợ: 750.000.000 ₫, khác:"
                        + " 120.000.000 ₫).",
                withOther);
        assertEquals("Tổng thu hiện tại của E là 1.000 ₫ (vé: 1.000 ₫, tài trợ: 0 ₫).", withoutOther);
    }

    @Test
    void budget_roundsUsedPercent() {
        // Given / Arrange
        final double usedPct = 92.4;

        // When / Act
        final String answer = ChatAnswers.budget(usedPct, 1_848_000_000L, 2_000_000_000L);

        // Then / Assert
        assertEquals("Ngân sách đã dùng 92%: chi thực tế 1.848.000.000 ₫ trên dự toán 2.000.000.000 ₫.", answer);
    }

    @Test
    void nextSession_withAndWithoutRoom() {
        // Given / Arrange
        final Instant start = Instant.parse("2026-11-24T02:00:00Z");

        // When / Act
        final String withRoom = ChatAnswers.nextSession("MLOps", start, "Hội trường Lạc Hồng");
        final String withoutRoom = ChatAnswers.nextSession("MLOps", start, null);

        // Then / Assert
        assertEquals("Phiên tiếp theo: \"MLOps\" lúc 24/11/2026 09:00 tại Hội trường Lạc Hồng.", withRoom);
        assertEquals("Phiên tiếp theo: \"MLOps\" lúc 24/11/2026 09:00.", withoutRoom);
    }

    @Test
    void noNextSession_andUnknown_useFeWording() {
        // Given / Arrange
        final String expectedUnknown = "Mình chưa hiểu câu hỏi. Bạn thử hỏi: \"Có bao nhiêu người tham dự?\", \"Doanh"
                + " thu hiện tại là bao nhiêu?\", \"Ngân sách đã dùng bao nhiêu?\", \"Phiên tiếp theo là gì?\","
                + " \"Tình hình check-in thế nào?\"";

        // When / Act
        final String none = ChatAnswers.noNextSession();
        final String unknown = ChatAnswers.unknown();

        // Then / Assert
        assertEquals("Không còn phiên nào sắp diễn ra.", none);
        assertEquals(expectedUnknown, unknown);
    }
}
