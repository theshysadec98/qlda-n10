package vn.nhom10.smartevent.ticketing.dto;

/**
 * FE {@code DiscountCode} ({@code src/domain/ticket.ts}).
 *
 * @param id discount code id
 * @param eventId event id
 * @param code code text
 * @param percent percentage off (0..100)
 * @param usageLimit maximum uses
 * @param used uses so far
 */
public record DiscountCodeResponse(String id, String eventId, String code, double percent, int usageLimit, int used) {}
