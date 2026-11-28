package vn.nhom10.smartevent.ticketing;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Payment status of an order. */
public enum OrderStatus implements CodedEnum {
    /** Code {@code "paid"}. */
    PAID("paid"),
    /** Code {@code "pending"}. */
    PENDING("pending"),
    /** Code {@code "refunded"}. */
    REFUNDED("refunded");

    private final String code;

    OrderStatus(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "paid"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static OrderStatus fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
