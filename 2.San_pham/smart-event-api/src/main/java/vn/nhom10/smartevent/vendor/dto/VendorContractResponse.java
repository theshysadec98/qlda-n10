package vn.nhom10.smartevent.vendor.dto;

import vn.nhom10.smartevent.vendor.ContractStatus;

/**
 * FE {@code VendorContract} ({@code src/domain/vendor.ts}); amounts in VND.
 *
 * @param id contract id
 * @param eventId event
 * @param vendorId vendor
 * @param title title
 * @param value contract value
 * @param paid amount paid so far
 * @param status contract status (lower-case code)
 */
public record VendorContractResponse(
        String id, String eventId, String vendorId, String title, long value, long paid, ContractStatus status) {}
