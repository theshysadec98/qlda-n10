package vn.nhom10.smartevent.program.rule;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import vn.nhom10.smartevent.common.persistence.CodedEnum;
import vn.nhom10.smartevent.common.time.DateRanges;

/** Session conflict detection ported from the FE {@code program.ts}. */
public final class SessionConflicts {

    private SessionConflicts() {}

    /** Kind of conflict; codes match the FE. */
    public enum Kind implements CodedEnum {
        /** Code {@code "room"}. */
        ROOM("room"),
        /** Code {@code "speaker"}. */
        SPEAKER("speaker");

        private final String code;

        Kind(String code) {
            this.code = code;
        }

        @Override
        public String code() {
            return code;
        }
    }

    /**
     * A conflicting pair.
     *
     * @param a earlier-listed session
     * @param b later-listed session
     * @param kind what they share
     */
    public record Conflict(SessionView a, SessionView b, Kind kind) {}

    /**
     * Pairs of sessions overlapping in time (half-open) that share a room or a speaker; a pair sharing both
     * yields one entry per kind (room first).
     *
     * @param sessions sessions to inspect
     * @return conflicts in input pair order
     */
    public static List<Conflict> find(List<SessionView> sessions) {
        final List<Conflict> conflicts = new ArrayList<>();
        for (int i = 0; i < sessions.size(); i++) {
            final SessionView a = sessions.get(i);
            final Set<String> speakersOfA = new HashSet<>(a.speakerIds());
            for (int j = i + 1; j < sessions.size(); j++) {
                final SessionView b = sessions.get(j);
                if (!DateRanges.overlaps(a.startAt(), a.endAt(), b.startAt(), b.endAt())) {
                    continue;
                }
                if (a.roomId().equals(b.roomId())) {
                    conflicts.add(new Conflict(a, b, Kind.ROOM));
                }
                if (!Collections.disjoint(speakersOfA, b.speakerIds())) {
                    conflicts.add(new Conflict(a, b, Kind.SPEAKER));
                }
            }
        }
        return conflicts;
    }
}
