package vn.nhom10.smartevent.budget.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;

class BudgetSummaryTest {

    @Test
    void of_itemsAndIncome_totalsAndFlagsOverspent() {
        // Given / Arrange
        final BudgetSummary.Item over = new BudgetSummary.Item("b1", 100, 120);
        final BudgetSummary.Item under = new BudgetSummary.Item("b2", 200, 50);

        // When / Act
        final BudgetSummary summary = BudgetSummary.of(List.of(over, under), List.of(400L));

        // Then / Assert
        assertEquals(300, summary.planned());
        assertEquals(170, summary.actual());
        assertEquals(400, summary.income());
        assertEquals(230, summary.balance());
        assertEquals(56.67, summary.usedPct(), 0.01);
        assertEquals(List.of(over), summary.overItems());
    }

    @Test
    void of_emptyInput_isAllZero() {
        // Given / Arrange
        final List<BudgetSummary.Item> noItems = Collections.emptyList();

        // When / Act
        final BudgetSummary summary = BudgetSummary.of(noItems, Collections.emptyList());

        // Then / Assert
        assertEquals(0, summary.planned());
        assertEquals(0, summary.actual());
        assertEquals(0, summary.income());
        assertEquals(0, summary.balance());
        assertEquals(0d, summary.usedPct());
        assertTrue(summary.overItems().isEmpty());
    }
}
