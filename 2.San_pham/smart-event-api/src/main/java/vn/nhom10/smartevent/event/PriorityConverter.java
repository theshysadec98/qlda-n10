package vn.nhom10.smartevent.event;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link Priority} as its lower-case code. */
@Converter(autoApply = true)
public class PriorityConverter extends CodeEnumConverter<Priority> {

    /** Creates the converter. */
    public PriorityConverter() {
        super(Priority::fromCode);
    }
}
