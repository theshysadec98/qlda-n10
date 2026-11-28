package vn.nhom10.smartevent.ticketing;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link TicketStatus} as its lower-case code. */
@Converter(autoApply = true)
public class TicketStatusConverter extends CodeEnumConverter<TicketStatus> {

    /** Creates the converter. */
    public TicketStatusConverter() {
        super(TicketStatus::fromCode);
    }
}
