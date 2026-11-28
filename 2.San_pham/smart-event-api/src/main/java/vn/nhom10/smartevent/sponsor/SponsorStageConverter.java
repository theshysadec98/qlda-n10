package vn.nhom10.smartevent.sponsor;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link SponsorStage} as its lower-case code. */
@Converter(autoApply = true)
public class SponsorStageConverter extends CodeEnumConverter<SponsorStage> {

    /** Creates the converter. */
    public SponsorStageConverter() {
        super(SponsorStage::fromCode);
    }
}
