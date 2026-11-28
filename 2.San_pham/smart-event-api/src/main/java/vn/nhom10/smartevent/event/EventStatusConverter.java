package vn.nhom10.smartevent.event;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link EventStatus} as its lower-case code. */
@Converter(autoApply = true)
public class EventStatusConverter extends CodeEnumConverter<EventStatus> {

    /** Creates the converter. */
    public EventStatusConverter() {
        super(EventStatus::fromCode);
    }
}
