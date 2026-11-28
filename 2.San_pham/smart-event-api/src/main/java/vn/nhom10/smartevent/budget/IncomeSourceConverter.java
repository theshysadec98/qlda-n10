package vn.nhom10.smartevent.budget;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link IncomeSource} as its lower-case code. */
@Converter(autoApply = true)
public class IncomeSourceConverter extends CodeEnumConverter<IncomeSource> {

    /** Creates the converter. */
    public IncomeSourceConverter() {
        super(IncomeSource::fromCode);
    }
}
