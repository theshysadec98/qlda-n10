package vn.nhom10.smartevent.common.text;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class FormatsTest {

    @ParameterizedTest
    @CsvSource({
        "0, 0 ₫",
        "999, 999 ₫",
        "1000, 1.000 ₫",
        "1250000, 1.250.000 ₫",
        "1240444000, 1.240.444.000 ₫",
        "-1500, -1.500 ₫"
    })
    void vnd_groupsThousandsWithDotsAndRegularSpace(long amount, String expected) {
        // Given / Arrange
        final String regularSpace = " ";

        // When / Act
        final String formatted = Formats.vnd(amount);

        // Then / Assert
        assertEquals(expected, formatted);
        assertEquals(regularSpace, formatted.substring(formatted.length() - 2, formatted.length() - 1));
    }

    @Test
    void dateTime_formatsInVietnamTime() {
        // Given / Arrange
        final Instant at = Instant.parse("2026-11-24T02:00:00Z");

        // When / Act
        final String formatted = Formats.dateTime(at);

        // Then / Assert
        assertEquals("24/11/2026 09:00", formatted);
    }

    @Test
    void dateTime_lateUtcEvening_isNextLocalDay() {
        // Given / Arrange
        final Instant at = Instant.parse("2026-12-31T17:05:00Z");

        // When / Act
        final String formatted = Formats.dateTime(at);

        // Then / Assert
        assertEquals("01/01/2027 00:05", formatted);
    }
}
