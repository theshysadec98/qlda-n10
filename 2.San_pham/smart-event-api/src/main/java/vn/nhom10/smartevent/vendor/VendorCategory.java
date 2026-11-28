package vn.nhom10.smartevent.vendor;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Service category of a vendor. */
public enum VendorCategory implements CodedEnum {
    /** Code {@code "catering"}. */
    CATERING("catering"),
    /** Code {@code "av"}. */
    AV("av"),
    /** Code {@code "decor"}. */
    DECOR("decor"),
    /** Code {@code "printing"}. */
    PRINTING("printing"),
    /** Code {@code "logistics"}. */
    LOGISTICS("logistics"),
    /** Code {@code "security"}. */
    SECURITY("security");

    private final String code;

    VendorCategory(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "catering"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static VendorCategory fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
