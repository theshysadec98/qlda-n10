package vn.nhom10.smartevent.program.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;

class SessionConflictsTest {

    private static Instant at(String hhmm) {
        return OffsetDateTime.parse("2026-12-01T" + hhmm + ":00+07:00").toInstant();
    }

    private static SessionView session(String id, String room, List<String> speakers, String from, String to) {
        return new SessionView(id, room, at(from), at(to), speakers);
    }

    @Test
    void find_overlapInSameRoom_returnsOneRoomConflict() {
        // Given / Arrange
        final SessionView a = session("a", "r1", List.of(), "09:00", "10:00");
        final SessionView b = session("b", "r1", List.of(), "09:30", "10:30");

        // When / Act
        final List<SessionConflicts.Conflict> result = SessionConflicts.find(List.of(a, b));

        // Then / Assert
        assertEquals(List.of(new SessionConflicts.Conflict(a, b, SessionConflicts.Kind.ROOM)), result);
    }

    @Test
    void find_backToBackSessions_noConflict() {
        // Given / Arrange
        final SessionView a = session("a", "r1", List.of(), "09:00", "10:00");
        final SessionView b = session("b", "r1", List.of(), "10:00", "11:00");

        // When / Act
        final List<SessionConflicts.Conflict> result = SessionConflicts.find(List.of(a, b));

        // Then / Assert
        assertTrue(result.isEmpty());
    }

    @Test
    void find_sameSpeakerInTwoRooms_returnsSpeakerConflict() {
        // Given / Arrange
        final SessionView a = session("a", "r1", List.of("s1"), "09:00", "10:00");
        final SessionView b = session("b", "r2", List.of("s1"), "09:30", "10:30");

        // When / Act
        final List<SessionConflicts.Conflict> result = SessionConflicts.find(List.of(a, b));

        // Then / Assert
        assertEquals(List.of(new SessionConflicts.Conflict(a, b, SessionConflicts.Kind.SPEAKER)), result);
    }

    @Test
    void find_differentRoomsAndSpeakers_noConflict() {
        // Given / Arrange
        final SessionView a = session("a", "r1", List.of("s1"), "09:00", "10:00");
        final SessionView b = session("b", "r2", List.of("s2"), "09:30", "10:30");

        // When / Act
        final List<SessionConflicts.Conflict> result = SessionConflicts.find(List.of(a, b));

        // Then / Assert
        assertTrue(result.isEmpty());
    }

    @Test
    void find_sameRoomAndSpeaker_yieldsOneEntryPerKind() {
        // Given / Arrange
        final SessionView a = session("a", "r1", List.of("s1"), "09:00", "10:00");
        final SessionView b = session("b", "r1", List.of("s1"), "09:30", "10:30");

        // When / Act
        final List<SessionConflicts.Conflict> result = SessionConflicts.find(List.of(a, b));

        // Then / Assert
        assertEquals(
                List.of(
                        new SessionConflicts.Conflict(a, b, SessionConflicts.Kind.ROOM),
                        new SessionConflicts.Conflict(a, b, SessionConflicts.Kind.SPEAKER)),
                result);
    }

    @Test
    void kindCodes_matchFrontend() {
        // Given / Arrange
        final SessionConflicts.Kind room = SessionConflicts.Kind.ROOM;

        // When / Act
        final String speakerCode = SessionConflicts.Kind.SPEAKER.code();

        // Then / Assert
        assertEquals("room", room.code());
        assertEquals("speaker", speakerCode);
    }
}
