package vn.nhom10.smartevent.analytics.rule;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Diacritics-insensitive text matching of the FE {@code ai.ts} ({@code fold}, {@code tokens}, {@code sameTopic}), so
 * keywords match questions and tracks typed without Vietnamese accents.
 */
public final class TextFold {

    private static final Pattern COMBINING_MARKS = Pattern.compile("[\\u0300-\\u036F]");
    private static final Pattern NON_ALPHANUMERIC = Pattern.compile("[^a-z0-9]+");
    private static final char D_STROKE = 'đ';
    private static final char D = 'd';

    private TextFold() {}

    /**
     * NFD, combining marks removed, lower-case {@code đ → d}, then lower case (same order as the FE: an upper-case
     * {@code Đ} therefore stays {@code đ}).
     *
     * @param text any text
     * @return folded text
     */
    public static String fold(String text) {
        final String withoutMarks = COMBINING_MARKS
                .matcher(Normalizer.normalize(text, Normalizer.Form.NFD))
                .replaceAll("");
        return withoutMarks.replace(D_STROKE, D).toLowerCase(Locale.ROOT);
    }

    /**
     * Folded words (letters and digits only) of a text.
     *
     * @param text any text
     * @return words in order; empty for blank text
     */
    public static List<String> tokens(String text) {
        return Arrays.stream(NON_ALPHANUMERIC.split(fold(text)))
                .filter(t -> !t.isEmpty())
                .toList();
    }

    /**
     * Whole-token match: every word of one side is a word of the other ("AI" matches "AI/ML", never "Blockchain").
     *
     * @param a first text
     * @param b second text
     * @return false when either side has no word
     */
    public static boolean sameTopic(String a, String b) {
        final List<String> ta = tokens(a);
        final List<String> tb = tokens(b);
        if (ta.isEmpty() || tb.isEmpty()) {
            return false;
        }
        return tb.containsAll(ta) || ta.containsAll(tb);
    }

    /**
     * Whether a folded text contains any of the (already folded) keywords as a substring.
     *
     * @param folded text passed through {@link #fold(String)}
     * @param keywords folded keywords
     * @return true when one keyword occurs
     */
    public static boolean containsAny(String folded, Collection<String> keywords) {
        return keywords.stream().anyMatch(folded::contains);
    }
}
