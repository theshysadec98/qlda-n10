package vn.nhom10.smartevent.sponsor.dto;

import jakarta.validation.constraints.NotNull;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.sponsor.SponsorStage;

/**
 * Body of {@code PATCH /sponsorships/{id}/stage}.
 *
 * @param stage new stage (lower-case code; any stage, like the FE pipeline board)
 */
public record SponsorStageRequest(
        @NotNull(message = Constants.Validation.STAGE_REQUIRED)
        SponsorStage stage) {}
