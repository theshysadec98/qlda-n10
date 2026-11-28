package vn.nhom10.smartevent.checkin;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link CheckInMethod} as its lower-case code. */
@Converter(autoApply = true)
public class CheckInMethodConverter extends CodeEnumConverter<CheckInMethod> {

    /** Creates the converter. */
    public CheckInMethodConverter() {
        super(CheckInMethod::fromCode);
    }
}
