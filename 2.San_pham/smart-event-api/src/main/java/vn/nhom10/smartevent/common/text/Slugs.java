package vn.nhom10.smartevent.common.text;

import java.text.Normalizer;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/** URL slugs, same algorithm as the FE mock {@code slugify} (Vietnamese diacritics stripped). */
public final class Slugs {

    private static final Pattern COMBINING_MARKS = Pattern.compile("[\u0300-\u036f]");
    private static final Pattern D_STROKE = Pattern.compile("[đĐ]");
    private static final Pattern NON_ALPHANUMERIC = Pattern.compile("[^a-z0-9]+");
    private static final Pattern EDGE_DASHES = Pattern.compile("^-+|-+$");
    private static final String DASH = "-";
    private static final String D = "d";
    private static final int FIRST_SUFFIX = 2;

    private Slugs() {}

    /**
     * Slugifies a display name: NFD, drop combining marks, {@code đ → d}, lower case, runs of other characters
     * become one dash, no leading/trailing dash.
     *
     * @param text display name
     * @param fallback slug used when nothing alphanumeric remains
     * @return slug, never empty
     */
    public static String slugify(String text, String fallback) {
        final String withoutMarks = COMBINING_MARKS
                .matcher(Normalizer.normalize(text, Normalizer.Form.NFD))
                .replaceAll("");
        final String ascii = D_STROKE.matcher(withoutMarks).replaceAll(D).toLowerCase(Locale.ROOT);
        final String dashed = NON_ALPHANUMERIC.matcher(ascii).replaceAll(DASH);
        final String slug = EDGE_DASHES.matcher(dashed).replaceAll("");
        return slug.isEmpty() ? fallback : slug;
    }

    /**
     * Makes {@code base} unique: {@code base} itself when free, otherwise the first free {@code base-N}, N ≥ 2.
     *
     * @param base slug to place
     * @param taken slugs already in use
     * @return free slug
     */
    public static String unique(String base, Set<String> taken) {
        if (!taken.contains(base)) {
            return base;
        }
        int suffix = FIRST_SUFFIX;
        while (taken.contains(base + DASH + suffix)) {
            suffix++;
        }
        return base + DASH + suffix;
    }
}
