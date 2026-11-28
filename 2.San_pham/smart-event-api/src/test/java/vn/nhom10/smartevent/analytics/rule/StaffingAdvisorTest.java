package vn.nhom10.smartevent.analytics.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import vn.nhom10.smartevent.analytics.dto.StaffingSuggestionResponse;
import vn.nhom10.smartevent.analytics.rule.StaffingAdvisor.PeopleReading;
import vn.nhom10.smartevent.analytics.rule.StaffingAdvisor.ShiftSlot;
import vn.nhom10.smartevent.analytics.rule.StaffingAdvisor.ZoneRef;

class StaffingAdvisorTest {

    private static final Instant AT = Instant.parse("2026-11-23T03:00:00Z");
    private static final ZoneRef HALL = new ZoneRef("z-1", "Hội trường");

    @Test
    void suggest_understaffedZone_needsOnePerFiftyPeople() {
        // Given / Arrange
        final Map<String, PeopleReading> latest = Map.of("z-1", new PeopleReading(AT, 401));
        final List<ShiftSlot> shifts = List.of(
                new ShiftSlot("st-1", "z-1", AT.minusSeconds(3600), AT.plusSeconds(3600)),
                new ShiftSlot("st-1", "z-1", AT.minusSeconds(60), AT.plusSeconds(60)),
                new ShiftSlot("st-2", "z-1", AT, AT.plusSeconds(60)),
                new ShiftSlot("st-3", "z-1", AT.minusSeconds(60), AT),
                new ShiftSlot("st-4", "z-2", AT.minusSeconds(60), AT.plusSeconds(60)));

        // When / Act
        final List<StaffingSuggestionResponse> out = StaffingAdvisor.suggest(List.of(HALL), latest, shifts);

        // Then / Assert
        assertEquals(
                List.of(new StaffingSuggestionResponse(
                        "z-1", 2, 9, "Hội trường: 401 người, cần 9 nhân sự (1 người/50), hiện có 2")),
                out);
    }

    @Test
    void suggest_enoughStaffOrNoReading_skipsZone() {
        // Given / Arrange
        final ZoneRef quiet = new ZoneRef("z-2", "Sảnh");
        final Map<String, PeopleReading> latest = Map.of("z-1", new PeopleReading(AT, 50));
        final List<ShiftSlot> shifts = List.of(new ShiftSlot("st-1", "z-1", AT, AT.plusSeconds(60)));

        // When / Act
        final List<StaffingSuggestionResponse> out = StaffingAdvisor.suggest(List.of(HALL, quiet), latest, shifts);

        // Then / Assert
        assertTrue(out.isEmpty());
    }

    @Test
    void suggest_zeroPeople_needsNobody() {
        // Given / Arrange
        final Map<String, PeopleReading> latest = Map.of("z-1", new PeopleReading(AT, 0));

        // When / Act
        final List<StaffingSuggestionResponse> out =
                StaffingAdvisor.suggest(List.of(HALL), latest, Collections.emptyList());

        // Then / Assert
        assertTrue(out.isEmpty());
    }
}
