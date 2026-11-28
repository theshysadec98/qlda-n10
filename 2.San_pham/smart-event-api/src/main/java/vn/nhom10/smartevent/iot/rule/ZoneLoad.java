package vn.nhom10.smartevent.iot.rule;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Zone occupancy level ported from the FE {@code iot.ts}: busy from 70%, over from 90%. */
public enum ZoneLoad implements CodedEnum {
    /** Code {@code "normal"}. */
    NORMAL("normal"),
    /** Code {@code "busy"}. */
    BUSY("busy"),
    /** Code {@code "over"}. */
    OVER("over");

    private static final double BUSY_FROM_PCT = 70;
    private static final double OVER_FROM_PCT = 90;

    private final String code;

    ZoneLoad(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Zone view.
     *
     * @param id zone id
     * @param capacity capacity
     */
    public record Zone(String id, int capacity) {}

    /**
     * Reading view.
     *
     * @param zoneId zone id
     * @param at reading time
     * @param people people count, {@code null} for temperature-only readings
     */
    public record Reading(String zoneId, Instant at, Integer people) {}

    /**
     * Occupancy in percent, unrounded.
     *
     * @param people people present
     * @param capacity zone capacity
     * @return percent, 0 when capacity is 0
     */
    public static double percent(int people, int capacity) {
        return capacity == 0 ? 0d : (double) people / capacity * 100;
    }

    /**
     * Load level; zero capacity is {@link #OVER} as soon as anyone is present.
     *
     * @param people people present
     * @param capacity zone capacity
     * @return level
     */
    public static ZoneLoad of(int people, int capacity) {
        if (capacity == 0) {
            return people > 0 ? OVER : NORMAL;
        }
        final double pct = percent(people, capacity);
        if (pct >= OVER_FROM_PCT) {
            return OVER;
        }
        return pct >= BUSY_FROM_PCT ? BUSY : NORMAL;
    }

    /**
     * Latest people count per zone id (by reading time); temperature-only readings are skipped.
     *
     * @param readings readings in any order
     * @return zone id to latest people count
     */
    public static Map<String, Integer> latestPeopleByZone(List<Reading> readings) {
        final Map<String, Reading> latest = new HashMap<>();
        for (final Reading r : readings) {
            if (r.people() == null) {
                continue;
            }
            latest.merge(r.zoneId(), r, (prev, next) -> next.at().isAfter(prev.at()) ? next : prev);
        }
        final Map<String, Integer> result = new HashMap<>();
        latest.forEach((zoneId, r) -> result.put(zoneId, r.people()));
        return result;
    }

    /**
     * Zones whose latest people reading is {@link #OVER}; zones without readings are skipped.
     *
     * @param zones zones
     * @param readings readings
     * @return overloaded zones in input order
     */
    public static List<Zone> overloaded(List<Zone> zones, List<Reading> readings) {
        final Map<String, Integer> people = latestPeopleByZone(readings);
        return zones.stream()
                .filter(z -> people.containsKey(z.id()) && of(people.get(z.id()), z.capacity()) == OVER)
                .toList();
    }
}
