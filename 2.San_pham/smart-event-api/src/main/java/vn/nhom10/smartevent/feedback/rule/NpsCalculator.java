package vn.nhom10.smartevent.feedback.rule;

import java.util.List;

/** Net Promoter Score ported from the FE {@code feedback.ts}. */
public final class NpsCalculator {

    private static final int PROMOTER_MIN = 9;
    private static final int DETRACTOR_MAX = 6;

    private NpsCalculator() {}

    /**
     * NPS result.
     *
     * @param nps -100..100, unrounded; 0 when empty
     * @param promoters scores of 9 or more
     * @param passives the rest
     * @param detractors scores of 6 or less
     * @param total number of scores
     */
    public record Result(double nps, int promoters, int passives, int detractors, int total) {}

    /**
     * Promoters minus detractors as percent of all scores.
     *
     * @param scores 0..10 scores
     * @return result
     */
    public static Result compute(List<Integer> scores) {
        final int total = scores.size();
        final int promoters =
                (int) scores.stream().filter(s -> s >= PROMOTER_MIN).count();
        final int detractors =
                (int) scores.stream().filter(s -> s <= DETRACTOR_MAX).count();
        final double nps = total == 0 ? 0d : (double) (promoters - detractors) / total * 100;
        return new Result(nps, promoters, total - promoters - detractors, detractors, total);
    }
}
