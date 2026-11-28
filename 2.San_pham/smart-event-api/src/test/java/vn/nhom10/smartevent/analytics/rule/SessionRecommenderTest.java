package vn.nhom10.smartevent.analytics.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;
import vn.nhom10.smartevent.analytics.rule.SessionRecommender.Pick;
import vn.nhom10.smartevent.analytics.rule.SessionRecommender.SessionSlot;

class SessionRecommenderTest {

    private static final Instant H9 = Instant.parse("2026-11-24T02:00:00Z");
    private static final Instant H10 = Instant.parse("2026-11-24T03:00:00Z");
    private static final Instant H14 = Instant.parse("2026-11-24T07:00:00Z");
    private static final Instant H15 = Instant.parse("2026-11-24T08:00:00Z");

    private static SessionSlot slot(String id, String track, Instant start, Instant end) {
        return new SessionSlot(id, track, start, end);
    }

    @Test
    void recommend_skipsSessionsOverlappingTheSchedule() {
        // Given / Arrange
        final List<SessionSlot> schedule = List.of(slot("mine", "Cloud", H9, H10));
        final List<SessionSlot> candidates = List.of(slot("a", "AI", H9, H10), slot("b", "AI", H14, H15));

        // When / Act
        final List<Pick> picks = SessionRecommender.recommend(List.of("AI"), schedule, candidates, 3);

        // Then / Assert
        assertEquals(List.of(new Pick("b", 1, "Khớp sở thích \"AI\" · chủ đề AI")), picks);
    }

    @Test
    void recommend_higherScoreFirst_thenEarliest_andPicksDoNotOverlapEachOther() {
        // Given / Arrange
        final List<SessionSlot> candidates = List.of(
                slot("early", "AI", H9, H10), slot("clash", "Cloud", H9, H10), slot("both", "AI Cloud", H14, H15));

        // When / Act
        final List<Pick> picks =
                SessionRecommender.recommend(List.of("AI", "Cloud"), Collections.emptyList(), candidates, 5);

        // Then / Assert
        assertEquals(
                List.of("both", "early"), picks.stream().map(Pick::sessionId).toList());
        assertEquals(2, picks.get(0).score());
        assertEquals(
                "Khớp sở thích \"AI\", \"Cloud\" · chủ đề AI Cloud",
                picks.get(0).reason());
    }

    @Test
    void recommend_respectsLimit() {
        // Given / Arrange
        final List<SessionSlot> candidates = List.of(slot("a", "AI", H9, H10), slot("b", "AI", H14, H15));

        // When / Act
        final List<Pick> picks = SessionRecommender.recommend(List.of("AI"), Collections.emptyList(), candidates, 1);

        // Then / Assert
        assertEquals(List.of("a"), picks.stream().map(Pick::sessionId).toList());
    }

    @Test
    void recommend_diacriticsInsensitive_wholeTokensOnly() {
        // Given / Arrange
        final List<SessionSlot> candidates =
                List.of(slot("sec", "Bảo mật", H9, H10), slot("chain", "Blockchain", H14, H15));

        // When / Act
        final List<Pick> picks =
                SessionRecommender.recommend(List.of("bao mat", "AI"), Collections.emptyList(), candidates, 5);

        // Then / Assert
        assertEquals(List.of("sec"), picks.stream().map(Pick::sessionId).toList());
    }

    @Test
    void recommend_noInterests_returnsEmpty() {
        // Given / Arrange
        final List<SessionSlot> candidates = List.of(slot("a", "AI", H9, H10));

        // When / Act
        final List<Pick> picks =
                SessionRecommender.recommend(Collections.emptyList(), Collections.emptyList(), candidates, 3);

        // Then / Assert
        assertTrue(picks.isEmpty());
    }
}
