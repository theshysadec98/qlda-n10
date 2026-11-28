package vn.nhom10.smartevent.analytics.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;
import vn.nhom10.smartevent.analytics.dto.FeedbackSummaryResponse;
import vn.nhom10.smartevent.analytics.dto.FeedbackSummaryResponse.Topic;
import vn.nhom10.smartevent.analytics.rule.FeedbackSummarizer.FeedbackText;

class FeedbackSummarizerTest {

    @Test
    void summarize_noFeedback_returnsPlaceholder() {
        // Given / Arrange
        final List<FeedbackText> rows = Collections.emptyList();

        // When / Act
        final FeedbackSummaryResponse summary = FeedbackSummarizer.summarize(rows);

        // Then / Assert
        assertEquals(
                new FeedbackSummaryResponse(
                        Collections.emptyList(),
                        Collections.emptyList(),
                        Collections.emptyList(),
                        "Chưa có phản hồi nào để tổng hợp."),
                summary);
    }

    @Test
    void summarize_talliesKeywordsBySentimentOfTheRating() {
        // Given / Arrange
        final List<FeedbackText> rows = List.of(
                new FeedbackText(10, 5, "ÂM THANH rất tốt, diễn giả hay"),
                new FeedbackText(9, 4, "Âm thanh ổn"),
                new FeedbackText(3, 2, "Chỗ gửi xe quá chật, âm thanh rè"),
                new FeedbackText(7, 3, "Khó tìm chỗ để xe"),
                new FeedbackText(8, 5, "Không có gì để nói"));

        // When / Act
        final FeedbackSummaryResponse summary = FeedbackSummarizer.summarize(rows);

        // Then / Assert
        assertEquals(
                List.of(
                        new Topic("Âm thanh", 3, Sentiment.POS),
                        new Topic("Gửi xe", 2, Sentiment.NEG),
                        new Topic("Diễn giả", 1, Sentiment.POS)),
                summary.topics());
        assertEquals(List.of("Âm thanh: 2 lượt khen", "Diễn giả: 1 lượt khen"), summary.positives());
        assertEquals(List.of("Gửi xe: 2 lượt phàn nàn", "Âm thanh: 1 lượt phàn nàn"), summary.negatives());
        assertEquals(
                "5 phản hồi, NPS 20, điểm trung bình 3.8/5. Được khen nhiều nhất: âm thanh. Cần cải thiện: gửi xe.",
                summary.summary());
    }

    @Test
    void summarize_averageRoundsHalfUpLikeToFixed() {
        // Given / Arrange: average 3.25 -> "3.3" (JS toFixed on an exact tie picks the larger)
        final List<FeedbackText> rows = List.of(
                new FeedbackText(9, 3, ""),
                new FeedbackText(9, 3, ""),
                new FeedbackText(9, 3, ""),
                new FeedbackText(9, 4, ""));

        // When / Act
        final FeedbackSummaryResponse summary = FeedbackSummarizer.summarize(rows);

        // Then / Assert
        assertEquals("4 phản hồi, NPS 100, điểm trung bình 3.3/5.", summary.summary());
    }
}
