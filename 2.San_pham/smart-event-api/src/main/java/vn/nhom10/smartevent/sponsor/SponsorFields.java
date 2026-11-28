package vn.nhom10.smartevent.sponsor;

/** Columns of a sponsor, shared by the entity and list projections. */
public interface SponsorFields {

    /** Returns {@code id}. */
    String getId();

    /** Returns {@code name}. */
    String getName();

    /** Returns {@code logoUrl}. */
    String getLogoUrl();

    /** Returns {@code contactName}. */
    String getContactName();
}
