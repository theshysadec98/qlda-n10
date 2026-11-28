package vn.nhom10.smartevent.attendee;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class AttendeeTest {

    private static Attendee attendeeWithSchedule(List<String> schedule) {
        return new Attendee(
                "a1",
                "e1",
                "Nguyen A",
                "a@mail.test",
                "0900",
                null,
                Segment.STANDARD,
                Instant.parse("2026-12-01T00:00:00Z"),
                List.of(),
                new ArrayList<>(schedule));
    }

    @Test
    void toggleSession_absent_addsAndReturnsTrue() {
        // Given / Arrange
        final Attendee attendee = attendeeWithSchedule(List.of("s1"));

        // When / Act
        final boolean scheduled = attendee.toggleSession("s2");

        // Then / Assert
        assertTrue(scheduled);
        assertEquals(List.of("s1", "s2"), attendee.getScheduleSessionIds());
    }

    @Test
    void toggleSession_present_removesAndReturnsFalse() {
        // Given / Arrange
        final Attendee attendee = attendeeWithSchedule(List.of("s1", "s2"));

        // When / Act
        final boolean scheduled = attendee.toggleSession("s1");

        // Then / Assert
        assertFalse(scheduled);
        assertEquals(List.of("s2"), attendee.getScheduleSessionIds());
    }

    @Test
    void getScheduleSessionIds_returnsUnmodifiableView() {
        // Given / Arrange
        final Attendee attendee = attendeeWithSchedule(List.of("s1"));
        final List<String> view = attendee.getScheduleSessionIds();

        // When / Act
        assertThrows(UnsupportedOperationException.class, () -> view.add("s2"));

        // Then / Assert
        assertEquals(List.of("s1"), attendee.getScheduleSessionIds());
    }
}
