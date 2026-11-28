package vn.nhom10.smartevent.sponsor.dto;

import jakarta.validation.constraints.NotNull;
import vn.nhom10.smartevent.common.Constants;

/**
 * Body of {@code PATCH /sponsor-benefits/{id}}.
 *
 * @param done whether the benefit is delivered
 */
public record BenefitDoneRequest(
        @NotNull(message = Constants.Validation.BENEFIT_DONE_REQUIRED)
        Boolean done) {}
