package vn.nhom10.smartevent.ticketing;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Lifecycle status of a ticket. */
public enum TicketStatus implements CodedEnum {
    /** Code {@code "valid"}. */
    VALID("valid"),
    /** Code {@code "used"}. */
    USED("used"),
    /** Code {@code "cancelled"}. */
    CANCELLED("cancelled");

    private final String code;

    TicketStatus(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "valid"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static TicketStatus fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
