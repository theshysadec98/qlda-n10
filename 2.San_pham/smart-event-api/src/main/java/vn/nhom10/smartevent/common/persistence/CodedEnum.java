package vn.nhom10.smartevent.common.persistence;

import com.fasterxml.jackson.annotation.JsonValue;
import java.util.Objects;

/** An enum persisted (and serialized) as a stable lower-case code shared with the frontend. */
public interface CodedEnum {

    /**
     * Returns the stable code stored in the database and exposed in JSON.
     *
     * @return lower-case code
     */
    @JsonValue
    String code();

    /**
     * Finds the constant whose {@link #code()} equals {@code code}.
     *
     * @param values all constants of the enum
     * @param code code to resolve (case-sensitive)
     * @param <E> enum type
     * @return matching constant
     * @throws IllegalArgumentException if no constant has that code; the message contains the code
     */
    static <E extends Enum<E> & CodedEnum> E lookup(E[] values, String code) {
        for (final E value : values) {
            if (Objects.equals(value.code(), code)) {
                return value;
            }
        }
        throw new IllegalArgumentException(
                "Unknown " + values.getClass().getComponentType().getSimpleName() + " code: " + code);
    }
}
