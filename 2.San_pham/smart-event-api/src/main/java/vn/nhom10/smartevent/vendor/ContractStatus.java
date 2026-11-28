package vn.nhom10.smartevent.vendor;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Lifecycle of a vendor contract. */
public enum ContractStatus implements CodedEnum {
    /** Code {@code "draft"}. */
    DRAFT("draft"),
    /** Code {@code "signed"}. */
    SIGNED("signed"),
    /** Code {@code "delivering"}. */
    DELIVERING("delivering"),
    /** Code {@code "completed"}. */
    COMPLETED("completed");

    private final String code;

    ContractStatus(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "draft"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static ContractStatus fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
