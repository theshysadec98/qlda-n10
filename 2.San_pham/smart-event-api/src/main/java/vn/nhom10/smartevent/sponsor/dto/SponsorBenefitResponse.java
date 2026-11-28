package vn.nhom10.smartevent.sponsor.dto;

/**
 * FE {@code SponsorBenefit} ({@code src/domain/sponsor.ts}).
 *
 * @param id benefit id
 * @param sponsorshipId sponsorship
 * @param title benefit description
 * @param done whether it was delivered
 */
public record SponsorBenefitResponse(String id, String sponsorshipId, String title, boolean done) {}
