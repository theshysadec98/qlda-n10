package vn.nhom10.smartevent.ticketing.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;
import vn.nhom10.smartevent.common.Constants;

/**
 * Body of {@code POST /orders/purchase} (FE {@code PurchaseInput}). Line rules (non-empty, positive quantities)
 * are checked by {@code PurchaseService} with the mock's message.
 *
 * @param eventId event of every line
 * @param attendeeId buyer; an attendee caller may only buy for itself
 * @param items order lines
 * @param discountCode optional code typed by the buyer (trimmed, case-insensitive)
 */
public record PurchaseRequest(
        @NotBlank(message = Constants.Validation.EVENT_REQUIRED)
        String eventId,

        @NotBlank(message = Constants.Validation.ATTENDEE_REQUIRED)
        String attendeeId,

        List<PurchaseItem> items,
        String discountCode) {}
