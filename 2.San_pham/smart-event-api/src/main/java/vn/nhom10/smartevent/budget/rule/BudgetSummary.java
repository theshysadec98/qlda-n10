package vn.nhom10.smartevent.budget.rule;

import java.util.List;

/**
 * Totals of an event budget (ported from the FE {@code budget.ts}).
 *
 * @param planned sum of planned amounts
 * @param actual sum of actual amounts
 * @param income sum of incomes
 * @param balance {@code income - actual}
 * @param usedPct {@code actual / planned} in percent, unrounded; 0 when nothing is planned
 * @param overItems items spent more than planned
 */
public record BudgetSummary(
        long planned, long actual, long income, long balance, double usedPct, List<Item> overItems) {

    /**
     * Budget line view.
     *
     * @param id item id
     * @param planned planned amount
     * @param actual actual amount
     */
    public record Item(String id, long planned, long actual) {}

    /**
     * Computes the summary.
     *
     * @param items budget items
     * @param incomes income amounts
     * @return summary
     */
    public static BudgetSummary of(List<Item> items, List<Long> incomes) {
        final long planned = items.stream().mapToLong(Item::planned).sum();
        final long actual = items.stream().mapToLong(Item::actual).sum();
        final long income = incomes.stream().mapToLong(Long::longValue).sum();
        final double usedPct = planned == 0 ? 0d : (double) actual / planned * 100;
        final List<Item> over =
                items.stream().filter(i -> i.actual() > i.planned()).toList();
        return new BudgetSummary(planned, actual, income, income - actual, usedPct, over);
    }
}
