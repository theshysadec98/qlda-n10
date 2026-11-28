package vn.nhom10.smartevent.vendor.dto;

import vn.nhom10.smartevent.vendor.VendorContractFields;
import vn.nhom10.smartevent.vendor.VendorDeliveryFields;
import vn.nhom10.smartevent.vendor.VendorFields;

/** Maps vendor entities / projection rows to their FE-shaped responses. */
public final class VendorMapper {

    private VendorMapper() {}

    /**
     * Maps a vendor.
     *
     * @param vendor entity or projection row
     * @return response
     */
    public static VendorResponse toResponse(VendorFields vendor) {
        return new VendorResponse(
                vendor.getId(),
                vendor.getName(),
                vendor.getCategory(),
                vendor.getContactName(),
                vendor.getPhone(),
                vendor.getRating());
    }

    /**
     * Maps a contract.
     *
     * @param contract entity or projection row
     * @return response
     */
    public static VendorContractResponse toResponse(VendorContractFields contract) {
        return new VendorContractResponse(
                contract.getId(),
                contract.getEventId(),
                contract.getVendorId(),
                contract.getTitle(),
                contract.getValue(),
                contract.getPaid(),
                contract.getStatus());
    }

    /**
     * Maps a delivery.
     *
     * @param delivery entity or projection row
     * @return response
     */
    public static VendorDeliveryResponse toResponse(VendorDeliveryFields delivery) {
        return new VendorDeliveryResponse(
                delivery.getId(),
                delivery.getContractId(),
                delivery.getItem(),
                delivery.getScheduledAt(),
                delivery.getStatus());
    }
}
