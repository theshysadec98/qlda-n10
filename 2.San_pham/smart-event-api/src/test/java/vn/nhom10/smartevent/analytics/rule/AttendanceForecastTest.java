package vn.nhom10.smartevent.analytics.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;
import vn.nhom10.smartevent.analytics.dto.ForecastPointResponse;

class AttendanceForecastTest {

    private static final LocalDate D1 = LocalDate.of(2026, 11, 1);

    @Test
    void forecast_noRegistrations_returnsEmpty() {
        // Given / Arrange
        final List<LocalDate> days = Collections.emptyList();

        // When / Act
        final List<ForecastPointResponse> points = AttendanceForecast.forecast(D1.plusDays(5), days);

        // Then / Assert
        assertTrue(points.isEmpty());
    }

    @Test
    void forecast_linearGrowth_extrapolatesToEventDayWithShowUpRate() {
        // Given / Arrange: 10 registrations per day on 3 days -> cumulative 10, 20, 30 (slope 10, intercept 10)
        final List<LocalDate> days = new ArrayList<>();
        for (int d = 0; d < 3; d++) {
            for (int i = 0; i < 10; i++) {
                days.add(D1.plusDays(d));
            }
        }

        // When / Act
        final List<ForecastPointResponse> points = AttendanceForecast.forecast(D1.plusDays(4), days);

        // Then / Assert
        assertEquals(5, points.size());
        assertEquals(new ForecastPointResponse("2026-11-01", 8, 10), points.get(0));
        assertEquals(new ForecastPointResponse("2026-11-03", 25, 30), points.get(2));
        assertEquals("2026-11-05", points.get(4).date());
        assertEquals(41, points.get(4).predicted());
        assertNull(points.get(4).actual());
    }

    @Test
    void forecast_eventBeforeLastRegistration_stopsAtLastObservedDay() {
        // Given / Arrange
        final List<LocalDate> days = List.of(D1.plusDays(2), D1);

        // When / Act
        final List<ForecastPointResponse> points = AttendanceForecast.forecast(D1, days);

        // Then / Assert
        assertEquals(3, points.size());
        assertEquals(1, points.get(0).actual());
        assertEquals(1, points.get(1).actual());
        assertEquals(2, points.get(2).actual());
    }

    @Test
    void forecast_singleDay_usesZeroSlope() {
        // Given / Arrange
        final List<LocalDate> days = List.of(D1, D1, D1);

        // When / Act
        final List<ForecastPointResponse> points = AttendanceForecast.forecast(D1.plusDays(1), days);

        // Then / Assert
        assertEquals(
                List.of(
                        new ForecastPointResponse("2026-11-01", 2, 3),
                        new ForecastPointResponse("2026-11-02", 2, null)),
                points);
    }
}
