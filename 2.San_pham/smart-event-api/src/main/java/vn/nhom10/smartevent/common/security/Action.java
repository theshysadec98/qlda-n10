package vn.nhom10.smartevent.common.security;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** What a role may do on a module; {@link #MANAGE} implies {@link #VIEW} (FE {@code Action}). */
public enum Action implements CodedEnum {
    /** Read-only access, code {@code "view"}. */
    VIEW("view"),
    /** Read and write access, code {@code "manage"}. */
    MANAGE("manage");

    private final String code;

    Action(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code {@code "view"} or {@code "manage"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown
     */
    public static Action fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
