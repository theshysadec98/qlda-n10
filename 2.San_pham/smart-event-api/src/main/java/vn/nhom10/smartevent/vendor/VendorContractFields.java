package vn.nhom10.smartevent.vendor;

/** Columns of a vendor contract, shared by the entity and list projections. */
public interface VendorContractFields {

    /** Returns {@code id}. */
    String getId();

    /** Returns {@code eventId}. */
    String getEventId();

    /** Returns {@code vendorId}. */
    String getVendorId();

    /** Returns {@code title}. */
    String getTitle();

    /** Returns {@code value}. */
    long getValue();

    /** Returns {@code paid}. */
    long getPaid();

    /** Returns {@code status}. */
    ContractStatus getStatus();
}
