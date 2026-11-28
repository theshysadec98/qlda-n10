package vn.nhom10.smartevent.analytics.rule;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import vn.nhom10.smartevent.analytics.dto.ForecastPointResponse;

/**
 * Attendance forecast of the FE {@code forecastAttendance}: least-squares line over cumulative daily registrations,
 * extended to the event's start day and scaled by the show-up rate. Arithmetic order matches the FE so results are
 * bit-identical.
 */
public final class AttendanceForecast {

    /** Share of registered attendees expected to show up. */
    static final double SHOW_UP_RATE = 0.82;

    private AttendanceForecast() {}

    /**
     * Computes the forecast.
     *
     * @param eventDay local start day of the event
     * @param registrationDays local day of every registration (any order)
     * @return one point per day from the first registration day to the later of the last registration day and the
     *     event day; empty without registrations
     */
    public static List<ForecastPointResponse> forecast(LocalDate eventDay, List<LocalDate> registrationDays) {
        if (registrationDays.isEmpty()) {
            return Collections.emptyList();
        }
        final LocalDate first = Collections.min(registrationDays);
        final int lastObserved = (int) ChronoUnit.DAYS.between(first, Collections.max(registrationDays));
        final int total = Math.max(lastObserved, (int) ChronoUnit.DAYS.between(first, eventDay));

        final int[] cumulative = new int[lastObserved + 1];
        registrationDays.forEach(d -> cumulative[(int) ChronoUnit.DAYS.between(first, d)]++);
        for (int i = 1; i < cumulative.length; i++) {
            cumulative[i] += cumulative[i - 1];
        }

        final int n = cumulative.length;
        final double meanX = (n - 1) / 2d;
        double sumY = 0;
        for (final int y : cumulative) {
            sumY += y;
        }
        final double meanY = sumY / n;
        double sxx = 0;
        double sxy = 0;
        for (int i = 0; i < n; i++) {
            sxx += (i - meanX) * (i - meanX);
        }
        for (int i = 0; i < n; i++) {
            sxy += (i - meanX) * (cumulative[i] - meanY);
        }
        final double slope = sxx == 0 ? 0 : sxy / sxx;
        final double intercept = meanY - slope * meanX;

        final List<ForecastPointResponse> points = new ArrayList<>(total + 1);
        for (int i = 0; i <= total; i++) {
            final long predicted = Math.round(Math.max(0, intercept + slope * i) * SHOW_UP_RATE);
            final Integer actual = i < n ? cumulative[i] : null;
            points.add(new ForecastPointResponse(first.plusDays(i).toString(), predicted, actual));
        }
        return points;
    }
}
