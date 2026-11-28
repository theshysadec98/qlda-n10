package vn.nhom10.smartevent.budget.dto;

import vn.nhom10.smartevent.budget.IncomeSource;

/**
 * FE {@code Income} ({@code src/domain/budget.ts}).
 *
 * @param id income id
 * @param eventId owning event
 * @param source source (lower-case code)
 * @param amount amount in VND
 * @param note note
 */
public record IncomeResponse(String id, String eventId, IncomeSource source, long amount, String note) {}
