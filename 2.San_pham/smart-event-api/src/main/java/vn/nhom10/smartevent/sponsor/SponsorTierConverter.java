package vn.nhom10.smartevent.sponsor;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link SponsorTier} as its lower-case code. */
@Converter(autoApply = true)
public class SponsorTierConverter extends CodeEnumConverter<SponsorTier> {

    /** Creates the converter. */
    public SponsorTierConverter() {
        super(SponsorTier::fromCode);
    }
}
