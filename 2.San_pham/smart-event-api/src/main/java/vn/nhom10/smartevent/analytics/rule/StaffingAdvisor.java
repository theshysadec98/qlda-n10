package vn.nhom10.smartevent.analytics.rule;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import vn.nhom10.smartevent.analytics.dto.StaffingSuggestionResponse;

/**
 * Staffing suggestions of the FE {@code suggestStaffing}: one staff member per {@value #PEOPLE_PER_STAFF} people in a
 * zone (latest people reading), counting distinct staff whose shift in that zone covers the reading time.
 */
public final class StaffingAdvisor {

    /** One staff member per this many people in a zone. */
    static final int PEOPLE_PER_STAFF = 50;

    private static final String REASON = "%s: %d người, cần %d nhân sự (1 người/%d), hiện có %d";

    private StaffingAdvisor() {}

    /**
     * Zone of the event.
     *
     * @param id zone id
     * @param name display name
     */
    public record ZoneRef(String id, String name) {}

    /**
     * Latest people count of a zone.
     *
     * @param at reading time
     * @param people people count
     */
    public record PeopleReading(Instant at, int people) {}

    /**
     * Shift of a staff member of the event.
     *
     * @param staffId staff id
     * @param zoneId zone id
     * @param startAt inclusive start
     * @param endAt exclusive end
     */
    public record ShiftSlot(String staffId, String zoneId, Instant startAt, Instant endAt) {}

    /**
     * Computes the suggestions.
     *
     * @param zones zones of the event, in output order
     * @param latest latest people reading per zone id (zones without one are skipped)
     * @param shifts shifts of the event's staff
     * @return suggestions for zones with fewer staff on shift than needed
     */
    public static List<StaffingSuggestionResponse> suggest(
            List<ZoneRef> zones, Map<String, PeopleReading> latest, List<ShiftSlot> shifts) {
        final List<StaffingSuggestionResponse> result = new ArrayList<>();
        for (final ZoneRef zone : zones) {
            final PeopleReading reading = latest.get(zone.id());
            if (reading == null) {
                continue;
            }
            final int onShift = shifts.stream()
                    .filter(s -> s.zoneId().equals(zone.id()) && covers(s, reading.at()))
                    .map(ShiftSlot::staffId)
                    .collect(Collectors.toSet())
                    .size();
            final int suggested = Math.ceilDiv(reading.people(), PEOPLE_PER_STAFF);
            if (onShift >= suggested) {
                continue;
            }
            result.add(new StaffingSuggestionResponse(
                    zone.id(),
                    onShift,
                    suggested,
                    String.format(
                            Locale.ROOT, REASON, zone.name(), reading.people(), suggested, PEOPLE_PER_STAFF, onShift)));
        }
        return result;
    }

    private static boolean covers(ShiftSlot shift, Instant at) {
        return !shift.startAt().isAfter(at) && at.isBefore(shift.endAt());
    }
}
