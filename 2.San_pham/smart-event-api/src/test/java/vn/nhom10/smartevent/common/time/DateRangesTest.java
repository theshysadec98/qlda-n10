package vn.nhom10.smartevent.common.time;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import org.junit.jupiter.api.Test;

class DateRangesTest {

    @Test
    void zone_isHoChiMinh() {
        // Given / Arrange
        final String expectedZoneId = "Asia/Ho_Chi_Minh";

        // When / Act
        final String actualZoneId = DateRanges.ZONE.getId();

        // Then / Assert
        assertEquals(expectedZoneId, actualZoneId);
    }

    @Test
    void startOfNextDay_vietnamEvening_returnsNextVietnamMidnight() {
        // Given / Arrange
        final Instant vietnamEvening =
                OffsetDateTime.parse("2026-11-23T20:00+07:00").toInstant();

        // When / Act
        final Instant result = DateRanges.startOfNextDay(vietnamEvening);

        // Then / Assert
        assertEquals(OffsetDateTime.parse("2026-11-24T00:00+07:00").toInstant(), result);
        assertEquals(Instant.parse("2026-11-23T17:00:00Z"), result);
    }

    @Test
    void startOfNextDay_utcEveningAlreadyNextDayInVietnam_returnsMidnightAfterVietnamDate() {
        // Given / Arrange
        final Instant utcEvening = Instant.parse("2026-11-23T20:00:00Z"); // 2026-11-24T03:00+07:00

        // When / Act
        final Instant result = DateRanges.startOfNextDay(utcEvening);

        // Then / Assert
        assertEquals(OffsetDateTime.parse("2026-11-25T00:00+07:00").toInstant(), result);
    }

    @Test
    void startOfDay_utcEveningAlreadyNextDayInVietnam_returnsVietnamMidnightOfThatDay() {
        // Given / Arrange
        final Instant utcEvening = Instant.parse("2026-11-23T20:00:00Z"); // 2026-11-24T03:00+07:00

        // When / Act
        final Instant result = DateRanges.startOfDay(utcEvening);

        // Then / Assert
        assertEquals(OffsetDateTime.parse("2026-11-24T00:00+07:00").toInstant(), result);
    }

    @Test
    void localDate_utcEveningAlreadyNextDayInVietnam_returnsVietnamDate() {
        // Given / Arrange
        final Instant utcEvening = Instant.parse("2026-11-23T20:00:00Z");

        // When / Act
        final LocalDate result = DateRanges.localDate(utcEvening);

        // Then / Assert
        assertEquals(LocalDate.of(2026, 11, 24), result);
    }

    @Test
    void overlaps_adjacentHalfOpenRanges_returnsFalse() {
        // Given / Arrange
        final Instant nine = OffsetDateTime.parse("2026-11-23T09:00+07:00").toInstant();
        final Instant ten = OffsetDateTime.parse("2026-11-23T10:00+07:00").toInstant();
        final Instant eleven = OffsetDateTime.parse("2026-11-23T11:00+07:00").toInstant();

        // When / Act
        final boolean result = DateRanges.overlaps(nine, ten, ten, eleven);

        // Then / Assert
        assertFalse(result);
    }

    @Test
    void overlaps_partiallyOverlappingRanges_returnsTrue() {
        // Given / Arrange
        final Instant nine = OffsetDateTime.parse("2026-11-23T09:00+07:00").toInstant();
        final Instant ten = OffsetDateTime.parse("2026-11-23T10:00+07:00").toInstant();
        final Instant nineThirty =
                OffsetDateTime.parse("2026-11-23T09:30+07:00").toInstant();
        final Instant tenThirty = OffsetDateTime.parse("2026-11-23T10:30+07:00").toInstant();

        // When / Act
        final boolean result = DateRanges.overlaps(nine, ten, nineThirty, tenThirty);

        // Then / Assert
        assertTrue(result);
    }

    @Test
    void shift_positiveDuration_movesInstantForward() {
        // Given / Arrange
        final Instant start = Instant.parse("2026-11-23T02:00:00Z");

        // When / Act
        final Instant result = DateRanges.shift(start, Duration.ofDays(2));

        // Then / Assert
        assertEquals(Instant.parse("2026-11-25T02:00:00Z"), result);
    }
}
