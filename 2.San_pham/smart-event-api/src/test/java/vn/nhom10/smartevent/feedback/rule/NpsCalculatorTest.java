package vn.nhom10.smartevent.feedback.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;

class NpsCalculatorTest {

    @Test
    void compute_mixedScores_promotersMinusDetractorsOverTotal() {
        // Given / Arrange
        final List<Integer> scores = List.of(10, 9, 8, 6, 0);

        // When / Act
        final NpsCalculator.Result result = NpsCalculator.compute(scores);

        // Then / Assert
        assertEquals(new NpsCalculator.Result(0, 2, 1, 2, 5), result);
    }

    @Test
    void compute_noScores_isZero() {
        // Given / Arrange
        final List<Integer> none = Collections.emptyList();

        // When / Act
        final NpsCalculator.Result result = NpsCalculator.compute(none);

        // Then / Assert
        assertEquals(0d, result.nps());
        assertEquals(0, result.total());
    }

    @Test
    void compute_allPromoters_isHundred() {
        // Given / Arrange
        final List<Integer> scores = List.of(9, 10);

        // When / Act
        final NpsCalculator.Result result = NpsCalculator.compute(scores);

        // Then / Assert
        assertEquals(100d, result.nps());
    }
}
