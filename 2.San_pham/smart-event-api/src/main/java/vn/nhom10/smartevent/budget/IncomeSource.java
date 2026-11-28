package vn.nhom10.smartevent.budget;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Source of an income entry. */
public enum IncomeSource implements CodedEnum {
    /** Code {@code "ticket"}. */
    TICKET("ticket"),
    /** Code {@code "sponsor"}. */
    SPONSOR("sponsor"),
    /** Code {@code "other"}. */
    OTHER("other");

    private final String code;

    IncomeSource(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "ticket"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static IncomeSource fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
