package vn.nhom10.smartevent.common.security;

import java.util.Optional;
import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Role of an application user. */
public enum Role implements CodedEnum {
    /** Code {@code "admin"}. */
    ADMIN("admin"),
    /** Code {@code "organizer"}. */
    ORGANIZER("organizer"),
    /** Code {@code "staff"}. */
    STAFF("staff"),
    /** Code {@code "attendee"}. */
    ATTENDEE("attendee"),
    /** Code {@code "sponsor"}. */
    SPONSOR("sponsor"),
    /** Code {@code "vendor"}. */
    VENDOR("vendor");

    private final String code;

    Role(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "admin"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static Role fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }

    /**
     * Lenient variant of {@link #fromCode(String)} for untrusted input such as token claims.
     *
     * @param code code to resolve (may be null)
     * @return matching constant, or empty when the code is unknown or null
     */
    public static Optional<Role> tryFromCode(String code) {
        try {
            return Optional.of(fromCode(code));
        } catch (IllegalArgumentException unknown) {
            return Optional.empty();
        }
    }
}
