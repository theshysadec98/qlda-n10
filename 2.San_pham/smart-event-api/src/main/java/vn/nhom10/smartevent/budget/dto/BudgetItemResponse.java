package vn.nhom10.smartevent.budget.dto;

import vn.nhom10.smartevent.budget.BudgetCategory;

/**
 * FE {@code BudgetItem} ({@code src/domain/budget.ts}).
 *
 * @param id budget line id
 * @param eventId owning event
 * @param category category (lower-case code)
 * @param name line name
 * @param planned planned amount in VND
 * @param actual actual amount in VND
 */
public record BudgetItemResponse(
        String id, String eventId, BudgetCategory category, String name, long planned, long actual) {}
