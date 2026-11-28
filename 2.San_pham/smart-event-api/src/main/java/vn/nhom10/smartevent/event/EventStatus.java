package vn.nhom10.smartevent.event;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Lifecycle status of an event. */
public enum EventStatus implements CodedEnum {
    /** Code {@code "draft"}. */
    DRAFT("draft"),
    /** Code {@code "published"}. */
    PUBLISHED("published"),
    /** Code {@code "ongoing"}. */
    ONGOING("ongoing"),
    /** Code {@code "ended"}. */
    ENDED("ended");

    private final String code;

    EventStatus(String code) {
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
    public static EventStatus fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
