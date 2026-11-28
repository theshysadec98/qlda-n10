package vn.nhom10.smartevent.vendor;

import java.time.Instant;

/** Columns of a vendor delivery, shared by the entity and list projections. */
public interface VendorDeliveryFields {

    /** Returns {@code id}. */
    String getId();

    /** Returns {@code contractId}. */
    String getContractId();

    /** Returns {@code item}. */
    String getItem();

    /** Returns {@code scheduledAt}. */
    Instant getScheduledAt();

    /** Returns {@code status}. */
    DeliveryStatus getStatus();
}
