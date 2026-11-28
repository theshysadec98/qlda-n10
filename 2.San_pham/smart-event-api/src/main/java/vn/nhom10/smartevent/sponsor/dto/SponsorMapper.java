package vn.nhom10.smartevent.sponsor.dto;

import vn.nhom10.smartevent.sponsor.BoothVisitFields;
import vn.nhom10.smartevent.sponsor.SponsorBenefitFields;
import vn.nhom10.smartevent.sponsor.SponsorFields;
import vn.nhom10.smartevent.sponsor.SponsorshipFields;

/** Maps sponsor entities / projection rows to their FE-shaped responses. */
public final class SponsorMapper {

    private SponsorMapper() {}

    /**
     * Maps a sponsor.
     *
     * @param sponsor entity or projection row
     * @return response
     */
    public static SponsorResponse toResponse(SponsorFields sponsor) {
        return new SponsorResponse(sponsor.getId(), sponsor.getName(), sponsor.getLogoUrl(), sponsor.getContactName());
    }

    /**
     * Maps a sponsorship.
     *
     * @param sponsorship entity or projection row
     * @return response
     */
    public static SponsorshipResponse toResponse(SponsorshipFields sponsorship) {
        return new SponsorshipResponse(
                sponsorship.getId(),
                sponsorship.getEventId(),
                sponsorship.getSponsorId(),
                sponsorship.getTier(),
                sponsorship.getAmount(),
                sponsorship.getStage());
    }

    /**
     * Maps a benefit.
     *
     * @param benefit entity or projection row
     * @return response
     */
    public static SponsorBenefitResponse toResponse(SponsorBenefitFields benefit) {
        return new SponsorBenefitResponse(
                benefit.getId(), benefit.getSponsorshipId(), benefit.getTitle(), benefit.isDone());
    }

    /**
     * Maps a booth visit.
     *
     * @param visit entity or projection row
     * @return response
     */
    public static BoothVisitResponse toResponse(BoothVisitFields visit) {
        return new BoothVisitResponse(visit.getId(), visit.getSponsorId(), visit.getAttendeeId(), visit.getAt());
    }
}
