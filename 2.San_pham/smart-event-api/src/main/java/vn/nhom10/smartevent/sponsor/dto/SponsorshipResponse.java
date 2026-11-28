package vn.nhom10.smartevent.sponsor.dto;

import vn.nhom10.smartevent.sponsor.SponsorStage;
import vn.nhom10.smartevent.sponsor.SponsorTier;

/**
 * FE {@code Sponsorship} ({@code src/domain/sponsor.ts}); amount in VND.
 *
 * @param id sponsorship id
 * @param eventId event
 * @param sponsorId sponsor
 * @param tier tier (lower-case code)
 * @param amount agreed amount
 * @param stage pipeline stage (lower-case code)
 */
public record SponsorshipResponse(
        String id, String eventId, String sponsorId, SponsorTier tier, long amount, SponsorStage stage) {}
