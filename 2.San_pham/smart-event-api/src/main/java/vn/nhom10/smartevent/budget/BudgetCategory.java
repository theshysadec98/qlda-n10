package vn.nhom10.smartevent.budget;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Budget line category. */
public enum BudgetCategory implements CodedEnum {
    /** Code {@code "venue"}. */
    VENUE("venue"),
    /** Code {@code "catering"}. */
    CATERING("catering"),
    /** Code {@code "av"}. */
    AV("av"),
    /** Code {@code "marketing"}. */
    MARKETING("marketing"),
    /** Code {@code "staff"}. */
    STAFF("staff"),
    /** Code {@code "decor"}. */
    DECOR("decor"),
    /** Code {@code "iot"}. */
    IOT("iot"),
    /** Code {@code "contingency"}. */
    CONTINGENCY("contingency");

    private final String code;

    BudgetCategory(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "venue"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static BudgetCategory fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
