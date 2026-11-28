package vn.nhom10.smartevent.iot;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link DeviceKind} as its lower-case code. */
@Converter(autoApply = true)
public class DeviceKindConverter extends CodeEnumConverter<DeviceKind> {

    /** Creates the converter. */
    public DeviceKindConverter() {
        super(DeviceKind::fromCode);
    }
}
