package vn.nhom10.smartevent.budget.dto;

import vn.nhom10.smartevent.budget.BudgetItemFields;
import vn.nhom10.smartevent.budget.IncomeFields;

/** Maps budget entities / projection rows to their FE-shaped responses. */
public final class BudgetMapper {

    private BudgetMapper() {}

    /**
     * Maps a budget line.
     *
     * @param item entity or projection row
     * @return response
     */
    public static BudgetItemResponse toResponse(BudgetItemFields item) {
        return new BudgetItemResponse(
                item.getId(),
                item.getEventId(),
                item.getCategory(),
                item.getName(),
                item.getPlanned(),
                item.getActual());
    }

    /**
     * Maps an income entry.
     *
     * @param income entity or projection row
     * @return response
     */
    public static IncomeResponse toResponse(IncomeFields income) {
        return new IncomeResponse(
                income.getId(), income.getEventId(), income.getSource(), income.getAmount(), income.getNote());
    }
}
