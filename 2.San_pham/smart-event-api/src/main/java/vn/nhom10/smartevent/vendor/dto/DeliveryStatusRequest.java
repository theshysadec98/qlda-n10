package vn.nhom10.smartevent.vendor.dto;

import jakarta.validation.constraints.NotNull;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.vendor.DeliveryStatus;

/**
 * Body of {@code PATCH /vendor-deliveries/{id}/status}.
 *
 * @param status requested status (lower-case code; must be the next step of the delivery flow)
 */
public record DeliveryStatusRequest(
        @NotNull(message = Constants.Validation.STATUS_REQUIRED)
        DeliveryStatus status) {}
