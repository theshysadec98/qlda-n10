package vn.nhom10.smartevent.sponsor;

/** Columns of a sponsor benefit, shared by the entity and list projections. */
public interface SponsorBenefitFields {

    /** Returns {@code id}. */
    String getId();

    /** Returns {@code sponsorshipId}. */
    String getSponsorshipId();

    /** Returns {@code title}. */
    String getTitle();

    /** Returns {@code done}. */
    boolean isDone();
}
