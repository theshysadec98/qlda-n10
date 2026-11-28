package vn.nhom10.smartevent.common.text;

import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.regex.Pattern;
import vn.nhom10.smartevent.common.time.DateRanges;

/** Display formats identical to the FE {@code src/lib/domain/format.ts} (used in Vietnamese answer texts). */
public final class Formats {

    private static final Pattern THOUSANDS = Pattern.compile("\\B(?=(\\d{3})+(?!\\d))");
    private static final String THOUSANDS_SEPARATOR = ".";
    private static final String MINUS = "-";
    /** Regular space (not NBSP, which {@code Intl} would emit) then the dong sign. */
    private static final String VND_SUFFIX = " ₫";

    private static final DateTimeFormatter DATE_TIME =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(DateRanges.ZONE);

    private Formats() {}

    /**
     * Integer VND as {@code "1.250.000 ₫"}: dot thousands separator, regular space before the sign.
     *
     * @param amount amount in dong
     * @return formatted amount, {@code "-"} prefixed when negative
     */
    public static String vnd(long amount) {
        final String grouped =
                THOUSANDS.matcher(Long.toString(Math.abs(amount))).replaceAll(THOUSANDS_SEPARATOR);
        return (amount < 0 ? MINUS : "") + grouped + VND_SUFFIX;
    }

    /**
     * Instant as {@code dd/MM/yyyy HH:mm} in the business time zone (FE {@code formatDateTime}).
     *
     * @param instant instant to format
     * @return local date and time
     */
    public static String dateTime(Instant instant) {
        return DATE_TIME.format(instant);
    }
}
