package vn.nhom10.smartevent.system;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.json.JsonMapper;
import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class SeedShifterTest {

    private static final JsonMapper MAPPER = JsonMapper.builder().build();
    private static final LocalDate ANCHOR = LocalDate.of(2026, 11, 23);
    /** 17:08 local on the anchor day. */
    private static final Instant BUILT_AT = Instant.parse("2026-11-23T10:08:00Z");

    private static JsonNode json(String text) throws IOException {
        return MAPPER.readTree(text);
    }

    @Test
    void shift_movesCalendarAnchoredFieldsByWholeDays() throws IOException {
        // Given / Arrange
        JsonNode db = json("""
                {"seededOn":"2026-11-23",
                 "events":[{"id":"e1","startAt":"2026-11-23T01:00:00.000Z","endAt":"2026-11-24T10:00:00.000Z"}],
                 "tickets":[{"salesStart":"2026-11-23T02:30:00.000Z"}]}""");
        LocalDate today = ANCHOR.plusDays(2);

        // When / Act
        JsonNode shifted = SeedShifter.shift(db, ANCHOR, today, BUILT_AT, BUILT_AT.plusSeconds(3 * 3600));

        // Then / Assert
        assertEquals("2026-11-25T01:00:00Z", shifted.at("/events/0/startAt").asText());
        assertEquals("2026-11-26T10:00:00Z", shifted.at("/events/0/endAt").asText());
        assertEquals("2026-11-25T02:30:00Z", shifted.at("/tickets/0/salesStart").asText());
    }

    @Test
    void shift_movesNowRelativeFieldsByTheExactLoadDelay() throws IOException {
        // Given / Arrange - built 17:08 local on the anchor day, loaded 00:05 local two days later
        Instant loadInstant = Instant.parse("2026-11-24T17:05:00Z");
        JsonNode db = json("""
                {"readings":[{"deviceId":"d1","at":"2026-11-23T10:03:00.000Z"}],
                 "devices":[{"id":"d1","lastSeen":"2026-11-23T10:07:00.000Z"}],
                 "checkIns":[{"id":"c1","at":"2026-11-23T09:00:00.000Z"}],
                 "boothVisits":[{"id":"b1","at":"2026-11-23T08:00:00.000Z"}],
                 "auditLogs":[{"id":"a1","at":"2026-11-23T09:30:00.000Z"}],
                 "shifts":[{"id":"s1","startAt":"2026-11-23T01:00:00.000Z","attendedAt":"2026-11-23T01:05:00.000Z"}]}""");

        // When / Act
        JsonNode shifted = SeedShifter.shift(db, ANCHOR, LocalDate.of(2026, 11, 25), BUILT_AT, loadInstant);

        // Then / Assert - delay is 30h57m; "N minutes before build" stays "N minutes before load"
        assertEquals("2026-11-24T17:00:00Z", shifted.at("/readings/0/at").asText());
        assertEquals("2026-11-24T17:04:00Z", shifted.at("/devices/0/lastSeen").asText());
        assertEquals("2026-11-24T15:57:00Z", shifted.at("/checkIns/0/at").asText());
        assertEquals("2026-11-24T14:57:00Z", shifted.at("/boothVisits/0/at").asText());
        assertEquals("2026-11-24T16:27:00Z", shifted.at("/auditLogs/0/at").asText());
        assertEquals("2026-11-24T08:02:00Z", shifted.at("/shifts/0/attendedAt").asText());
        assertEquals("2026-11-25T01:00:00Z", shifted.at("/shifts/0/startAt").asText());
    }

    @Test
    void shift_movesBackwardsWhenTodayIsBeforeAnchor() throws IOException {
        // Given / Arrange
        JsonNode db = json("{\"events\":[{\"startAt\":\"2026-11-23T01:00:00.000Z\"}]}");

        // When / Act
        JsonNode shifted = SeedShifter.shift(db, ANCHOR, ANCHOR.minusDays(3), BUILT_AT, BUILT_AT.minusSeconds(60));

        // Then / Assert
        assertEquals("2026-11-20T01:00:00Z", shifted.at("/events/0/startAt").asText());
    }

    @Test
    void shift_leavesNonDateFieldsUntouchedAndDoesNotMutateInput() throws IOException {
        // Given / Arrange
        JsonNode db = json("""
                {"seededOn":"2026-11-23",
                 "events":[{"id":"e1","name":"VN Tech Summit","capacity":1200,"startAt":"2026-11-23T01:00:00.000Z"}]}""");
        JsonNode before = db.deepCopy();

        // When / Act
        JsonNode shifted = SeedShifter.shift(db, ANCHOR, ANCHOR.plusDays(2), BUILT_AT, BUILT_AT);

        // Then / Assert
        assertEquals("e1", shifted.at("/events/0/id").asText());
        assertEquals("VN Tech Summit", shifted.at("/events/0/name").asText());
        assertEquals(1200, shifted.at("/events/0/capacity").asInt());
        assertEquals("2026-11-25", shifted.get("seededOn").asText());
        assertEquals(before, db);
    }

    @Test
    void shift_rejectsDateLikeValueInUnknownField() throws IOException {
        // Given / Arrange
        JsonNode db = json("""
                {"events":[{"id":"e1","startAt":"2026-11-23T01:00:00.000Z","openedOn":"2026-11-23T01:00:00.000Z"}],
                 "notes":["2026-11-23T01:00:00Z"]}""");

        // When / Act
        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> SeedShifter.shift(db, ANCHOR, ANCHOR.plusDays(1), BUILT_AT, BUILT_AT));

        // Then / Assert
        assertTrue(error.getMessage().contains("events[0].openedOn"), error.getMessage());
        assertTrue(error.getMessage().contains("notes[0]"), error.getMessage());
    }

    @Test
    void shift_acceptsTheBundledSeedFile() throws IOException {
        // Given / Arrange
        JsonNode seed;
        try (InputStream in = getClass().getResourceAsStream("/seed/seed.json")) {
            seed = MAPPER.readTree(in);
        }
        LocalDate anchor = LocalDate.parse(seed.get("anchorDate").asText());
        Instant builtAt = Instant.parse(seed.get("builtAt").asText());

        // When / Act
        JsonNode shifted =
                SeedShifter.shift(seed.get("db"), anchor, anchor.plusDays(5), builtAt, builtAt.plusSeconds(60));

        // Then / Assert
        assertEquals(anchor.plusDays(5).toString(), shifted.get("seededOn").asText());
        assertEquals(seed.get("db").get("events").size(), shifted.get("events").size());
    }
}
