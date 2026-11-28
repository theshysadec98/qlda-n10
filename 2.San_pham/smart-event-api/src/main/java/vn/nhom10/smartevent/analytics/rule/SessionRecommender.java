package vn.nhom10.smartevent.analytics.rule;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;
import vn.nhom10.smartevent.common.time.DateRanges;

/**
 * Session recommendations of the FE {@code recommendSessions}: sessions whose track shares a topic with the
 * attendee's interests, best score first then earliest start, skipping sessions that overlap the attendee's schedule
 * or an earlier pick.
 */
public final class SessionRecommender {

    private static final String REASON_PREFIX = "Khớp sở thích \"";
    private static final String REASON_JOIN = "\", \"";
    private static final String REASON_TRACK = "\" · chủ đề ";

    private static final Comparator<Scored> BEST_FIRST =
            Comparator.comparingInt((Scored s) -> s.matched.size()).reversed().thenComparing(s -> s.slot.startAt());

    private SessionRecommender() {}

    /**
     * Time slot and track of a session.
     *
     * @param id session id
     * @param track session track
     * @param startAt inclusive start
     * @param endAt exclusive end
     */
    public record SessionSlot(String id, String track, Instant startAt, Instant endAt) {}

    /**
     * One recommendation.
     *
     * @param sessionId recommended session
     * @param score number of matched interests
     * @param reason Vietnamese explanation (FE wording)
     */
    public record Pick(String sessionId, int score, String reason) {}

    private record Scored(SessionSlot slot, List<String> matched) {}

    /**
     * Picks sessions to recommend.
     *
     * @param interests attendee interests
     * @param schedule sessions already in the attendee's schedule
     * @param candidates event sessions not in the schedule, in catalogue order (start, then id); ties keep this order
     * @param limit maximum number of picks
     * @return picks, best first
     */
    public static List<Pick> recommend(
            List<String> interests, List<SessionSlot> schedule, List<SessionSlot> candidates, int limit) {
        final List<Scored> scored = candidates.stream()
                .map(slot -> new Scored(
                        slot,
                        interests.stream()
                                .filter(interest -> TextFold.sameTopic(interest, slot.track()))
                                .toList()))
                .filter(s -> !s.matched.isEmpty())
                .sorted(BEST_FIRST)
                .toList();

        final List<Pick> picks = new ArrayList<>();
        final List<SessionSlot> taken = new ArrayList<>(schedule);
        for (final Scored s : scored) {
            if (picks.size() >= limit) {
                break;
            }
            if (taken.stream().anyMatch(t -> overlaps(t, s.slot))) {
                continue;
            }
            taken.add(s.slot);
            picks.add(new Pick(s.slot.id(), s.matched.size(), reason(s)));
        }
        return picks;
    }

    private static boolean overlaps(SessionSlot a, SessionSlot b) {
        return DateRanges.overlaps(a.startAt(), a.endAt(), b.startAt(), b.endAt());
    }

    private static String reason(Scored s) {
        return s.matched.stream().collect(Collectors.joining(REASON_JOIN, REASON_PREFIX, REASON_TRACK))
                + s.slot.track();
    }
}
