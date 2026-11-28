package vn.nhom10.smartevent.event;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Priority of a plan task. */
public enum Priority implements CodedEnum {
    /** Code {@code "low"}. */
    LOW("low"),
    /** Code {@code "medium"}. */
    MEDIUM("medium"),
    /** Code {@code "high"}. */
    HIGH("high");

    private final String code;

    Priority(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "low"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static Priority fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
