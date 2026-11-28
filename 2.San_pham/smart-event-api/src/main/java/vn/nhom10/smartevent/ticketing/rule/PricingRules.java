package vn.nhom10.smartevent.ticketing.rule;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;

/** Order pricing and discount rules ported from the FE mock {@code orders.ts}. */
public final class PricingRules {

    private PricingRules() {}

    /**
     * One order line.
     *
     * @param unitPrice price per ticket in VND
     * @param qty number of tickets
     */
    public record Line(long unitPrice, int qty) {}

    /**
     * Discount code view.
     *
     * @param code the code text
     * @param percent percentage off (0..100)
     * @param usageLimit maximum number of uses
     * @param used uses so far
     */
    public record Discount(String code, double percent, int usageLimit, int used) {}

    /**
     * Sum of {@code unitPrice * qty}.
     *
     * @param lines order lines
     * @return subtotal in VND
     */
    public static long subtotal(List<Line> lines) {
        return lines.stream().mapToLong(l -> l.unitPrice() * l.qty()).sum();
    }

    /**
     * Order total, identical to the mock: total-based rounding {@code round(subtotal * (1 - percent / 100))},
     * not {@code subtotal - round(subtotal * percent / 100)} (the two differ on .5 cases).
     *
     * @param lines order lines
     * @param discount optional discount
     * @return total in VND
     */
    public static long total(List<Line> lines, Optional<Discount> discount) {
        final long subtotal = subtotal(lines);
        return discount.map(d -> Math.round(subtotal * (1 - d.percent() / 100))).orElse(subtotal);
    }

    /**
     * Resolves the discount typed by the buyer among the event's codes (trim, case-insensitive).
     *
     * @param input typed code, may be null or blank (no discount)
     * @param eventCodes the event's discount codes
     * @return the discount, empty when no code was typed
     * @throws ApiException VALIDATION (400) when the code is unknown (invalid input), CONFLICT (409) when it is
     *     exhausted (business state)
     */
    public static Optional<Discount> resolveDiscount(String input, List<Discount> eventCodes) {
        if (input == null || input.trim().isEmpty()) {
            return Optional.empty();
        }
        final String wanted = input.trim().toLowerCase(Locale.ROOT);
        final Discount found = eventCodes.stream()
                .filter(d -> d.code().toLowerCase(Locale.ROOT).equals(wanted))
                .findFirst()
                .orElseThrow(() -> new ApiException(ErrorCode.VALIDATION, Constants.Messages.INVALID_DISCOUNT));
        if (found.used() >= found.usageLimit()) {
            throw new ApiException(ErrorCode.CONFLICT, Constants.Messages.DISCOUNT_EXHAUSTED);
        }
        return Optional.of(found);
    }
}
