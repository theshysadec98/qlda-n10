package vn.nhom10.smartevent.vendor.dto;

import vn.nhom10.smartevent.vendor.VendorCategory;

/**
 * FE {@code Vendor} ({@code src/domain/vendor.ts}).
 *
 * @param id vendor id
 * @param name name
 * @param category service category (lower-case code)
 * @param contactName contact person
 * @param phone phone number
 * @param rating rating, 0 to 5
 */
public record VendorResponse(
        String id, String name, VendorCategory category, String contactName, String phone, double rating) {}
