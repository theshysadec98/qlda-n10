package vn.nhom10.smartevent.common.time;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import vn.nhom10.smartevent.common.Constants;

/**
 * Single entry point for day-bound and range arithmetic in the business time zone.
 *
 * <p>All ranges are half-open {@code [start, end)}: query a day with {@code >= startOfDay} and
 * {@code < startOfNextDay}, never an inclusive end-of-day. All arguments must be non-null.
 */
public final class DateRanges {

    /** Business time zone ({@value Constants#ZONE_ID}). */
    public static final ZoneId ZONE = ZoneId.of(Constants.ZONE_ID);

    private DateRanges() {}

    /**
     * Returns the start (00:00) of the business day containing {@code instant}.
     *
     * @param instant any instant
     * @return midnight of that day in {@link #ZONE}
     */
    public static Instant startOfDay(Instant instant) {
        return localDate(instant).atStartOfDay(ZONE).toInstant();
    }

    /**
     * Returns the start (00:00) of the business day after the one containing {@code instant}; use it as
     * the exclusive upper bound of a day range.
     *
     * @param instant any instant
     * @return midnight of the following day in {@link #ZONE}
     */
    public static Instant startOfNextDay(Instant instant) {
        return localDate(instant).plusDays(1).atStartOfDay(ZONE).toInstant();
    }

    /**
     * Tells whether two half-open ranges {@code [aStart, aEnd)} and {@code [bStart, bEnd)} share at least
     * one instant; ranges that only touch (one ends when the other starts) do not overlap.
     *
     * @param aStart inclusive start of range A
     * @param aEnd exclusive end of range A
     * @param bStart inclusive start of range B
     * @param bEnd exclusive end of range B
     * @return {@code true} if the ranges overlap
     */
    public static boolean overlaps(Instant aStart, Instant aEnd, Instant bStart, Instant bEnd) {
        return aStart.isBefore(bEnd) && bStart.isBefore(aEnd);
    }

    /**
     * Returns the calendar date of {@code instant} in the business time zone.
     *
     * @param instant any instant
     * @return local date in {@link #ZONE}
     */
    public static LocalDate localDate(Instant instant) {
        return LocalDate.ofInstant(instant, ZONE);
    }

    /**
     * Moves {@code instant} by {@code offset} (negative to move backwards), e.g. to re-anchor demo data.
     *
     * @param instant instant to move
     * @param offset amount to add
     * @return shifted instant
     */
    public static Instant shift(Instant instant, Duration offset) {
        return instant.plus(offset);
    }
}
