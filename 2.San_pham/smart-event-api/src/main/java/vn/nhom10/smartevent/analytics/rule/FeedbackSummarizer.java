package vn.nhom10.smartevent.analytics.rule;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import vn.nhom10.smartevent.analytics.dto.FeedbackSummaryResponse;
import vn.nhom10.smartevent.analytics.dto.FeedbackSummaryResponse.Topic;
import vn.nhom10.smartevent.feedback.rule.NpsCalculator;

/**
 * Keyword-dictionary feedback summary of the FE {@code summarizeFeedback}: a comment mentioning a topic keyword counts
 * as praise when its star rating is at least {@value #POSITIVE_FROM_RATING}, otherwise as a complaint.
 */
public final class FeedbackSummarizer {

    /** Ratings from this value count as praise. */
    static final int POSITIVE_FROM_RATING = 4;

    /** Display topic → keywords (lower case, with accents), in FE order (ties keep it). */
    private static final List<Map.Entry<String, List<String>>> TOPIC_KEYWORDS = List.of(
            Map.entry("Âm thanh", List.of("âm thanh")),
            Map.entry("Xếp hàng", List.of("xếp hàng")),
            Map.entry("Đồ ăn", List.of("đồ ăn")),
            Map.entry("Diễn giả", List.of("diễn giả")),
            Map.entry("Wifi", List.of("wifi")),
            Map.entry("Gửi xe", List.of("để xe", "gửi xe")));

    private static final String EMPTY_SUMMARY = "Chưa có phản hồi nào để tổng hợp.";
    private static final String PRAISE = "%s: %d lượt khen";
    private static final String COMPLAINT = "%s: %d lượt phàn nàn";
    private static final String HEADLINE = "%d phản hồi, NPS %d, điểm trung bình %s/5.";
    private static final String TOP_POSITIVE = " Được khen nhiều nhất: %s.";
    private static final String TOP_NEGATIVE = " Cần cải thiện: %s.";
    private static final int AVERAGE_DECIMALS = 1;

    private FeedbackSummarizer() {}

    /**
     * Scores and comment of one feedback.
     *
     * @param nps 0..10 recommendation score
     * @param rating 1..5 star rating
     * @param comment free text (may be empty)
     */
    public record FeedbackText(int nps, int rating, String comment) {}

    private record Tally(String topic, int pos, int neg) {}

    /**
     * Summarises an event's feedback.
     *
     * @param rows feedback of the event
     * @return summary; topic lists are empty when no keyword occurs
     */
    public static FeedbackSummaryResponse summarize(List<FeedbackText> rows) {
        final List<String> comments =
                rows.stream().map(f -> f.comment().toLowerCase(Locale.ROOT)).toList();
        final List<Tally> tally = new ArrayList<>();
        for (final Map.Entry<String, List<String>> entry : TOPIC_KEYWORDS) {
            int pos = 0;
            int neg = 0;
            for (int i = 0; i < rows.size(); i++) {
                final String comment = comments.get(i);
                if (entry.getValue().stream().noneMatch(comment::contains)) {
                    continue;
                }
                if (rows.get(i).rating() >= POSITIVE_FROM_RATING) {
                    pos++;
                } else {
                    neg++;
                }
            }
            if (pos + neg > 0) {
                tally.add(new Tally(entry.getKey(), pos, neg));
            }
        }

        final List<Topic> topics = tally.stream()
                .map(t -> new Topic(t.topic(), t.pos() + t.neg(), t.pos() >= t.neg() ? Sentiment.POS : Sentiment.NEG))
                .sorted(Comparator.comparingInt(Topic::count).reversed())
                .toList();
        final List<String> positives = tally.stream()
                .filter(t -> t.pos() > 0)
                .sorted(Comparator.comparingInt(Tally::pos).reversed())
                .map(t -> String.format(Locale.ROOT, PRAISE, t.topic(), t.pos()))
                .toList();
        final List<String> negatives = tally.stream()
                .filter(t -> t.neg() > 0)
                .sorted(Comparator.comparingInt(Tally::neg).reversed())
                .map(t -> String.format(Locale.ROOT, COMPLAINT, t.topic(), t.neg()))
                .toList();

        if (rows.isEmpty()) {
            return new FeedbackSummaryResponse(positives, negatives, topics, EMPTY_SUMMARY);
        }
        return new FeedbackSummaryResponse(positives, negatives, topics, summaryText(rows, topics));
    }

    private static String summaryText(List<FeedbackText> rows, List<Topic> topics) {
        final double nps = NpsCalculator.compute(
                        rows.stream().map(FeedbackText::nps).toList())
                .nps();
        double ratingSum = 0;
        for (final FeedbackText f : rows) {
            ratingSum += f.rating();
        }
        final double average = ratingSum / rows.size();
        final StringBuilder text =
                new StringBuilder(String.format(Locale.ROOT, HEADLINE, rows.size(), Math.round(nps), toFixed(average)));
        firstWith(topics, Sentiment.POS)
                .ifPresent(t -> text.append(String.format(Locale.ROOT, TOP_POSITIVE, lower(t))));
        firstWith(topics, Sentiment.NEG)
                .ifPresent(t -> text.append(String.format(Locale.ROOT, TOP_NEGATIVE, lower(t))));
        return text.toString();
    }

    private static Optional<Topic> firstWith(List<Topic> topics, Sentiment sentiment) {
        return topics.stream().filter(t -> t.sentiment() == sentiment).findFirst();
    }

    private static String lower(Topic topic) {
        return topic.topic().toLowerCase(Locale.ROOT);
    }

    /** JS {@code toFixed}: exact binary value rounded, ties toward the larger (non-negative input). */
    private static String toFixed(double value) {
        return new BigDecimal(value)
                .setScale(AVERAGE_DECIMALS, RoundingMode.HALF_UP)
                .toPlainString();
    }
}
