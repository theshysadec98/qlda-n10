package vn.nhom10.smartevent.attendee;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link Segment} as its lower-case code. */
@Converter(autoApply = true)
public class SegmentConverter extends CodeEnumConverter<Segment> {

    /** Creates the converter. */
    public SegmentConverter() {
        super(Segment::fromCode);
    }
}
