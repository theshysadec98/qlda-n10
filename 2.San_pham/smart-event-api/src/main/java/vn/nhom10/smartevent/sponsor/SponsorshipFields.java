package vn.nhom10.smartevent.sponsor;

/** Columns of a sponsorship, shared by the entity and list projections. */
public interface SponsorshipFields {

    /** Returns {@code id}. */
    String getId();

    /** Returns {@code eventId}. */
    String getEventId();

    /** Returns {@code sponsorId}. */
    String getSponsorId();

    /** Returns {@code tier}. */
    SponsorTier getTier();

    /** Returns {@code amount}. */
    long getAmount();

    /** Returns {@code stage}. */
    SponsorStage getStage();
}
