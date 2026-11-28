package vn.nhom10.smartevent.analytics.rule;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;
import org.springframework.lang.Nullable;
import vn.nhom10.smartevent.common.text.Formats;

/** Vietnamese answers of the simulated assistant, worded exactly like the FE {@code chat} in {@code ai.ts}. */
public final class ChatAnswers {

    /** Sample questions suggested for an unknown question (FE {@code SAMPLE_QUESTIONS} of {@code ai.ts}). */
    static final List<String> SAMPLE_QUESTIONS = List.of(
            "Có bao nhiêu người tham dự?",
            "Doanh thu hiện tại là bao nhiêu?",
            "Ngân sách đã dùng bao nhiêu?",
            "Phiên tiếp theo là gì?",
            "Tình hình check-in thế nào?");

    private static final String CHECK_IN = "Đã check-in %d/%d vé (%d%%).";
    private static final String PEOPLE = "%s hiện có %d người đăng ký tham dự.";
    private static final String REVENUE = "Tổng thu hiện tại của %s là %s (%s).";
    private static final String REVENUE_TICKET = "vé: ";
    private static final String REVENUE_SPONSOR = "tài trợ: ";
    private static final String REVENUE_OTHER = "khác: ";
    private static final String BUDGET = "Ngân sách đã dùng %d%%: chi thực tế %s trên dự toán %s.";
    private static final String NEXT_SESSION = "Phiên tiếp theo: \"%s\" lúc %s%s.";
    private static final String ROOM_PREFIX = " tại ";
    private static final String NO_NEXT_SESSION = "Không còn phiên nào sắp diễn ra.";
    private static final String UNKNOWN_PREFIX = "Mình chưa hiểu câu hỏi. Bạn thử hỏi: ";
    private static final String QUOTE = "\"";
    private static final String LIST_SEPARATOR = ", ";
    private static final double PERCENT = 100;

    private ChatAnswers() {}

    /**
     * Check-in progress.
     *
     * @param checkedIn check-ins of the event
     * @param issued tickets of the event that are not cancelled
     * @return answer; rate 0% without tickets
     */
    public static String checkIn(long checkedIn, long issued) {
        final long rate = issued == 0 ? 0 : Math.round((double) checkedIn / issued * PERCENT);
        return String.format(Locale.ROOT, CHECK_IN, checkedIn, issued, rate);
    }

    /**
     * Registered attendee count.
     *
     * @param eventName event name
     * @param people attendees of the event
     * @return answer
     */
    public static String people(String eventName, long people) {
        return String.format(Locale.ROOT, PEOPLE, eventName, people);
    }

    /**
     * Income totals by source; "khác" only when positive.
     *
     * @param eventName event name
     * @param ticket ticket income
     * @param sponsor sponsor income
     * @param other other income
     * @return answer
     */
    public static String revenue(String eventName, long ticket, long sponsor, long other) {
        final List<String> parts =
                new ArrayList<>(List.of(REVENUE_TICKET + Formats.vnd(ticket), REVENUE_SPONSOR + Formats.vnd(sponsor)));
        if (other > 0) {
            parts.add(REVENUE_OTHER + Formats.vnd(other));
        }
        return String.format(
                Locale.ROOT,
                REVENUE,
                eventName,
                Formats.vnd(ticket + sponsor + other),
                String.join(LIST_SEPARATOR, parts));
    }

    /**
     * Budget usage.
     *
     * @param usedPct actual / planned in percent, unrounded
     * @param actual actual spending
     * @param planned planned spending
     * @return answer
     */
    public static String budget(double usedPct, long actual, long planned) {
        return String.format(Locale.ROOT, BUDGET, Math.round(usedPct), Formats.vnd(actual), Formats.vnd(planned));
    }

    /**
     * The next session.
     *
     * @param title session title
     * @param startAt session start
     * @param roomName room name, {@code null} when the room is unknown
     * @return answer
     */
    public static String nextSession(String title, Instant startAt, @Nullable String roomName) {
        final String room = roomName == null ? "" : ROOM_PREFIX + roomName;
        return String.format(Locale.ROOT, NEXT_SESSION, title, Formats.dateTime(startAt), room);
    }

    /**
     * Answer when no session starts after now.
     *
     * @return answer
     */
    public static String noNextSession() {
        return NO_NEXT_SESSION;
    }

    /**
     * Answer to an unknown question: the sample questions, quoted.
     *
     * @return answer
     */
    public static String unknown() {
        return SAMPLE_QUESTIONS.stream()
                .map(q -> QUOTE + q + QUOTE)
                .collect(Collectors.joining(LIST_SEPARATOR, UNKNOWN_PREFIX, ""));
    }
}
