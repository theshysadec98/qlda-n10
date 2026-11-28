package vn.nhom10.smartevent.staff;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link StaffPosition} as its lower-case code. */
@Converter(autoApply = true)
public class StaffPositionConverter extends CodeEnumConverter<StaffPosition> {

    /** Creates the converter. */
    public StaffPositionConverter() {
        super(StaffPosition::fromCode);
    }
}
