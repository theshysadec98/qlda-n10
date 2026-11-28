package vn.nhom10.smartevent.event;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Kanban status of a plan task. */
public enum TaskStatus implements CodedEnum {
    /** Code {@code "todo"}. */
    TODO("todo"),
    /** Code {@code "doing"}. */
    DOING("doing"),
    /** Code {@code "review"}. */
    REVIEW("review"),
    /** Code {@code "done"}. */
    DONE("done");

    private final String code;

    TaskStatus(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "todo"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static TaskStatus fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
