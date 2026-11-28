package vn.nhom10.smartevent.budget;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link BudgetCategory} as its lower-case code. */
@Converter(autoApply = true)
public class BudgetCategoryConverter extends CodeEnumConverter<BudgetCategory> {

    /** Creates the converter. */
    public BudgetCategoryConverter() {
        super(BudgetCategory::fromCode);
    }
}
