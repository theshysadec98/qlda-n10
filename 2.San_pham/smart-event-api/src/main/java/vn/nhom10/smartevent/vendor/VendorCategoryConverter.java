package vn.nhom10.smartevent.vendor;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link VendorCategory} as its lower-case code. */
@Converter(autoApply = true)
public class VendorCategoryConverter extends CodeEnumConverter<VendorCategory> {

    /** Creates the converter. */
    public VendorCategoryConverter() {
        super(VendorCategory::fromCode);
    }
}
