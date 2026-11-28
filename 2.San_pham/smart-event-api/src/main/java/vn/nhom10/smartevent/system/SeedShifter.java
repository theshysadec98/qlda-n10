package vn.nhom10.smartevent.system;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import vn.nhom10.smartevent.common.time.DateRanges;

/**
 * Re-anchors the shared demo seed to "today". Two classes of date-time fields are shifted differently:
 *
 * <ul>
 *   <li>{@link #DATE_FIELDS} are calendar-anchored (built from a day offset such as "tomorrow 08:00"): moved by
 *       whole days ({@code today - anchor}) so relative timing (an event running today, one ended 30 days ago)
 *       is kept.
 *   <li>{@link #NOW_RELATIVE_FIELDS} were computed from the build instant ("N minutes ago", check-ins between
 *       opening and now): moved by the exact duration {@code loadInstant - builtAt}, so they stay "N minutes
 *       ago" and never end up in the future.
 * </ul>
 *
 * <p>Fields are recognised by name, never by guessing from values. To stop a future FE field from silently
 * staying unshifted, any string that looks like an ISO date-time but sits in a field outside both sets makes
 * {@link #shift} fail loudly, listing every offending path. The sets are derived from the FE domain types
 * ({@code isoDate} properties) and the seed builders; nested rows (order items, session ratings) carry no dates.
 */
public final class SeedShifter {

    /** Calendar-anchored JSON field names (shifted by whole days). */
    public static final Set<String> DATE_FIELDS = Set.of(
            "at",
            "attendedAt",
            "createdAt",
            "dueAt",
            "endAt",
            "lastSeen",
            "salesEnd",
            "salesStart",
            "scheduledAt",
            "startAt");

    /**
     * Now-relative fields as {@code collection -> field names} (shifted by {@code loadInstant - builtAt}).
     * They take precedence over {@link #DATE_FIELDS} for the same name (e.g. {@code at}).
     */
    public static final Map<String, Set<String>> NOW_RELATIVE_FIELDS = Map.of(
            "readings", Set.of("at"),
            "devices", Set.of("lastSeen"),
            "checkIns", Set.of("at"),
            "boothVisits", Set.of("at"),
            "auditLogs", Set.of("at"),
            "shifts", Set.of("attendedAt"));

    /** Top-level field recording the local day the data is relative to; rewritten to {@code today}. */
    static final String SEEDED_ON_FIELD = "seededOn";

    private static final Pattern ISO_INSTANT =
            Pattern.compile("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})");

    /** Path of a row directly inside a top-level collection, e.g. {@code readings[12]}. */
    private static final Pattern ROW_PATH = Pattern.compile("(\\w+)\\[\\d+]");

    private SeedShifter() {}

    private record Offsets(Duration days, Duration now) {}

    /**
     * Returns a copy of {@code db} with all date-time fields shifted and {@code seededOn} set to {@code today};
     * the input is not modified.
     *
     * @param db the seed's {@code db} object
     * @param anchor local day (Asia/Ho_Chi_Minh) the calendar-anchored dates are relative to
     * @param today local day to re-anchor to
     * @param builtAt instant the seed was built at (the {@code now} of the FE builder)
     * @param loadInstant instant the seed is being loaded at
     * @return shifted deep copy
     * @throws IllegalArgumentException if an ISO date-time value sits in a field known to neither field set
     */
    public static JsonNode shift(JsonNode db, LocalDate anchor, LocalDate today, Instant builtAt, Instant loadInstant) {
        Offsets offsets = new Offsets(
                Duration.ofDays(ChronoUnit.DAYS.between(anchor, today)), Duration.between(builtAt, loadInstant));
        JsonNode copy = db.deepCopy();
        List<String> unknown = new ArrayList<>();
        walk(copy, "", offsets, unknown);
        if (!unknown.isEmpty()) {
            throw new IllegalArgumentException("Date-like values in fields missing from SeedShifter.DATE_FIELDS"
                    + " / NOW_RELATIVE_FIELDS: " + String.join(", ", unknown));
        }
        if (copy instanceof ObjectNode root && root.has(SEEDED_ON_FIELD)) {
            root.put(SEEDED_ON_FIELD, today.toString());
        }
        return copy;
    }

    private static void walk(JsonNode node, String path, Offsets offsets, List<String> unknown) {
        if (node instanceof ObjectNode object) {
            List<String> names = new ArrayList<>();
            object.fieldNames().forEachRemaining(names::add);
            for (String name : names) {
                JsonNode child = object.get(name);
                if (child.isTextual() && isNowRelative(path, name)) {
                    object.put(name, shiftInstant(child.asText(), offsets.now()));
                } else if (child.isTextual() && DATE_FIELDS.contains(name)) {
                    object.put(name, shiftInstant(child.asText(), offsets.days()));
                } else {
                    visit(child, path.isEmpty() ? name : path + "." + name, offsets, unknown);
                }
            }
        } else if (node instanceof ArrayNode array) {
            for (int i = 0; i < array.size(); i++) {
                visit(array.get(i), path + "[" + i + "]", offsets, unknown);
            }
        }
    }

    private static boolean isNowRelative(String rowPath, String field) {
        Matcher row = ROW_PATH.matcher(rowPath);
        return row.matches()
                && NOW_RELATIVE_FIELDS.getOrDefault(row.group(1), Set.of()).contains(field);
    }

    private static void visit(JsonNode child, String path, Offsets offsets, List<String> unknown) {
        if (child.isTextual()) {
            if (ISO_INSTANT.matcher(child.asText()).matches()) {
                unknown.add(path);
            }
        } else {
            walk(child, path, offsets, unknown);
        }
    }

    private static String shiftInstant(String text, Duration offset) {
        return DateRanges.shift(Instant.parse(text), offset).toString();
    }
}
