package vn.nhom10.smartevent.vendor;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link ContractStatus} as its lower-case code. */
@Converter(autoApply = true)
public class ContractStatusConverter extends CodeEnumConverter<ContractStatus> {

    /** Creates the converter. */
    public ContractStatusConverter() {
        super(ContractStatus::fromCode);
    }
}
