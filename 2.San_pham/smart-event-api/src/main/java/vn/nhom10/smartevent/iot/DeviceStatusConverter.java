package vn.nhom10.smartevent.iot;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link DeviceStatus} as its lower-case code. */
@Converter(autoApply = true)
public class DeviceStatusConverter extends CodeEnumConverter<DeviceStatus> {

    /** Creates the converter. */
    public DeviceStatusConverter() {
        super(DeviceStatus::fromCode);
    }
}
