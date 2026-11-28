package vn.nhom10.smartevent.vendor;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Lifecycle of a vendor delivery. */
public enum DeliveryStatus implements CodedEnum {
    /** Code {@code "scheduled"}. */
    SCHEDULED("scheduled"),
    /** Code {@code "in_transit"}. */
    IN_TRANSIT("in_transit"),
    /** Code {@code "delivered"}. */
    DELIVERED("delivered"),
    /** Code {@code "installed"}. */
    INSTALLED("installed");

    private final String code;

    DeliveryStatus(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "scheduled"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static DeliveryStatus fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
