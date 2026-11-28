package vn.nhom10.smartevent.analytics.dto;

import java.util.List;
import vn.nhom10.smartevent.analytics.rule.Sentiment;

/**
 * Keyword summary of an event's feedback (FE {@code FeedbackSummary}).
 *
 * @param positives {@code "<topic>: <n> lượt khen"}, most praised first
 * @param negatives {@code "<topic>: <n> lượt phàn nàn"}, most criticised first
 * @param topics mentioned topics, most mentioned first
 * @param summary one-paragraph Vietnamese summary
 */
public record FeedbackSummaryResponse(
        List<String> positives, List<String> negatives, List<Topic> topics, String summary) {

    /**
     * A mentioned topic.
     *
     * @param topic display name
     * @param count comments mentioning it
     * @param sentiment {@code pos} when praises are at least complaints
     */
    public record Topic(String topic, int count, Sentiment sentiment) {}
}
