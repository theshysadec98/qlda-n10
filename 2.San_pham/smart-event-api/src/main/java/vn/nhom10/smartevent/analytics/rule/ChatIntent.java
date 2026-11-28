package vn.nhom10.smartevent.analytics.rule;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * Intents of the simulated assistant (FE {@code chat}), matched on the folded question in declaration order: check-in
 * first, so "bao nhiêu người đã check-in" is a check-in question rather than a people count.
 */
public enum ChatIntent {
    /** Check-in progress. */
    CHECK_IN(List.of("check-in", "checkin", "check in", "diem danh")),
    /** Registered attendee count. */
    PEOPLE(List.of("bao nhieu nguoi", "so nguoi", "nguoi tham du")),
    /** Income totals. */
    REVENUE(List.of("doanh thu", "tong thu")),
    /** Budget usage. */
    BUDGET(List.of("ngan sach")),
    /** Next session after now. */
    NEXT_SESSION(List.of("phien tiep theo", "phien ke tiep", "phien sap toi")),
    /** Anything else. */
    UNKNOWN(Collections.emptyList());

    private final List<String> keywords;

    ChatIntent(List<String> keywords) {
        this.keywords = keywords;
    }

    /**
     * Detects the intent of a question (diacritics- and case-insensitive substring match).
     *
     * @param question question as typed
     * @return first matching intent, {@link #UNKNOWN} when none matches
     */
    public static ChatIntent detect(String question) {
        final String folded = TextFold.fold(question);
        return Arrays.stream(values())
                .filter(intent -> TextFold.containsAny(folded, intent.keywords))
                .findFirst()
                .orElse(UNKNOWN);
    }
}
