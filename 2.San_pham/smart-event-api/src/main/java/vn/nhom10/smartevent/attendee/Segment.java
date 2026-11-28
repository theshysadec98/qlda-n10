package vn.nhom10.smartevent.attendee;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Marketing segment of an attendee. */
public enum Segment implements CodedEnum {
    /** Code {@code "standard"}. */
    STANDARD("standard"),
    /** Code {@code "vip"}. */
    VIP("vip"),
    /** Code {@code "student"}. */
    STUDENT("student"),
    /** Code {@code "press"}. */
    PRESS("press");

    private final String code;

    Segment(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "standard"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static Segment fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
