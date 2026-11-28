package vn.nhom10.smartevent.vendor;

/** Columns of a vendor, shared by the entity and list projections. */
public interface VendorFields {

    /** Returns {@code id}. */
    String getId();

    /** Returns {@code name}. */
    String getName();

    /** Returns {@code category}. */
    VendorCategory getCategory();

    /** Returns {@code contactName}. */
    String getContactName();

    /** Returns {@code phone}. */
    String getPhone();

    /** Returns {@code rating}. */
    double getRating();
}
