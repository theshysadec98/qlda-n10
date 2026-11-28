package vn.nhom10.smartevent.ticketing.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;

class PricingRulesTest {

    private static final PricingRules.Discount TECH20 = new PricingRules.Discount("TECH20", 20, 100, 5);

    @Test
    void total_twoTicketsWithTech20_appliesTwentyPercent() {
        // Given / Arrange
        final List<PricingRules.Line> lines = List.of(new PricingRules.Line(1_000_000, 2));

        // When / Act
        final long total = PricingRules.total(lines, Optional.of(TECH20));

        // Then / Assert
        assertEquals(1_600_000L, total);
    }

    @Test
    void total_noDiscount_isSubtotal() {
        // Given / Arrange
        final List<PricingRules.Line> lines =
                List.of(new PricingRules.Line(500_000, 1), new PricingRules.Line(300_000, 3));

        // When / Act
        final long subtotal = PricingRules.subtotal(lines);
        final long total = PricingRules.total(lines, Optional.empty());

        // Then / Assert
        assertEquals(1_400_000L, subtotal);
        assertEquals(1_400_000L, total);
    }

    @Test
    void total_roundsTheTotalNotTheDiscount_likeTheMock() {
        // Given / Arrange: 105 * (1 - 0.5) = 52.5 rounds to 53 (a discount-based formula would give 52)
        final List<PricingRules.Line> lines = List.of(new PricingRules.Line(105, 1));

        // When / Act
        final long total = PricingRules.total(lines, Optional.of(new PricingRules.Discount("HALF", 50, 10, 0)));

        // Then / Assert
        assertEquals(53L, total);
    }

    @Test
    void resolveDiscount_blankOrNullCode_isEmpty() {
        // Given / Arrange
        final List<PricingRules.Discount> codes = List.of(TECH20);

        // When / Act
        final Optional<PricingRules.Discount> blank = PricingRules.resolveDiscount("  ", codes);
        final Optional<PricingRules.Discount> none = PricingRules.resolveDiscount(null, codes);

        // Then / Assert
        assertTrue(blank.isEmpty());
        assertTrue(none.isEmpty());
    }

    @Test
    void resolveDiscount_codeIgnoringCaseAndPadding_returnsDiscount() {
        // Given / Arrange
        final List<PricingRules.Discount> codes = List.of(TECH20);

        // When / Act
        final Optional<PricingRules.Discount> found = PricingRules.resolveDiscount(" tech20 ", codes);

        // Then / Assert
        assertEquals(Optional.of(TECH20), found);
    }

    @Test
    void resolveDiscount_unknownCode_throwsValidationInvalidDiscount() {
        // Given / Arrange
        final List<PricingRules.Discount> codes = List.of(TECH20);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> PricingRules.resolveDiscount("NOPE", codes));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Mã giảm giá không hợp lệ", ex.getDetail());
    }

    @Test
    void resolveDiscount_exhaustedCode_throwsExhausted() {
        // Given / Arrange
        final List<PricingRules.Discount> codes = List.of(new PricingRules.Discount("FULL", 10, 5, 5));

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> PricingRules.resolveDiscount("FULL", codes));

        // Then / Assert
        assertEquals(ErrorCode.CONFLICT, ex.getCode());
        assertEquals("Mã giảm giá đã hết lượt sử dụng", ex.getDetail());
    }
}
