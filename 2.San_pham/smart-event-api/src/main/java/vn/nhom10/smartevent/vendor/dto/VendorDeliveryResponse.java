package vn.nhom10.smartevent.vendor.dto;

import java.time.Instant;
import vn.nhom10.smartevent.vendor.DeliveryStatus;

/**
 * FE {@code VendorDelivery} ({@code src/domain/vendor.ts}).
 *
 * @param id delivery id
 * @param contractId contract
 * @param item delivered item
 * @param scheduledAt planned delivery time
 * @param status delivery status (lower-case code)
 */
public record VendorDeliveryResponse(
        String id, String contractId, String item, Instant scheduledAt, DeliveryStatus status) {}
