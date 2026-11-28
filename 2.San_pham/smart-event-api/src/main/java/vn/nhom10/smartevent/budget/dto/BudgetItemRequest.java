package vn.nhom10.smartevent.budget.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import vn.nhom10.smartevent.budget.BudgetCategory;
import vn.nhom10.smartevent.common.Constants;

/**
 * Body of {@code PUT /budget-items} (FE {@code BudgetItemInput}): without {@code id} the line is created, with
 * {@code id} the existing line is replaced. Amounts are whole VND (a fractional JSON number is rejected as malformed).
 *
 * @param id existing line to replace, or null to create
 * @param eventId owning event
 * @param category category
 * @param name line name
 * @param planned planned amount, at least 0
 * @param actual actual amount, at least 0
 */
public record BudgetItemRequest(
        String id,

        @NotBlank(message = Constants.Validation.EVENT_REQUIRED)
        String eventId,

        @NotNull(message = Constants.Validation.BUDGET_CATEGORY_REQUIRED)
        BudgetCategory category,

        @NotBlank(message = Constants.Validation.BUDGET_NAME_REQUIRED)
        @Size(max = Constants.Limits.BUDGET_NAME_MAX, message = Constants.Validation.BUDGET_NAME_TOO_LONG)
        String name,

        @NotNull(message = Constants.Validation.PLANNED_INVALID)
        @Min(value = 0, message = Constants.Validation.PLANNED_INVALID)
        Long planned,

        @NotNull(message = Constants.Validation.ACTUAL_INVALID)
        @Min(value = 0, message = Constants.Validation.ACTUAL_INVALID)
        Long actual) {}
