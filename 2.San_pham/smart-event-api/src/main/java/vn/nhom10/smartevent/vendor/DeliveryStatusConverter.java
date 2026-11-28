package vn.nhom10.smartevent.vendor;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link DeliveryStatus} as its lower-case code. */
@Converter(autoApply = true)
public class DeliveryStatusConverter extends CodeEnumConverter<DeliveryStatus> {

    /** Creates the converter. */
    public DeliveryStatusConverter() {
        super(DeliveryStatus::fromCode);
    }
}
