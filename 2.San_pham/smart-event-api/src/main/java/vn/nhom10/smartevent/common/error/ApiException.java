package vn.nhom10.smartevent.common.error;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import vn.nhom10.smartevent.common.Constants;

/**
 * Business exception rendered by {@link GlobalExceptionHandler} as an RFC 9457 {@code ProblemDetail}
 * whose {@code detail} is the Vietnamese message shown to the user.
 */
public class ApiException extends RuntimeException {

    private final ErrorCode code;
    private final Map<String, String> errors;

    /**
     * Creates an exception.
     *
     * @param code error category (decides the HTTP status)
     * @param detail user-facing Vietnamese message
     */
    public ApiException(ErrorCode code, String detail) {
        this(code, detail, Collections.emptyMap());
    }

    /**
     * Creates an exception carrying per-item messages, rendered as the {@code errors} property of the
     * {@code ProblemDetail} (e.g. import row number to message).
     *
     * @param code error category (decides the HTTP status)
     * @param detail user-facing Vietnamese message
     * @param errors item key to message; iteration order is kept
     */
    public ApiException(ErrorCode code, String detail, Map<String, String> errors) {
        super(detail);
        this.code = Objects.requireNonNull(code, "code");
        this.errors = Collections.unmodifiableMap(new LinkedHashMap<>(Objects.requireNonNull(errors, "errors")));
    }

    /**
     * Creates a 404 with detail {@code "Không tìm thấy " + entityLabel}.
     *
     * @param entityLabel Vietnamese label of the missing entity, e.g. {@code "vé"}
     * @return not-found exception
     */
    public static ApiException notFound(String entityLabel) {
        return new ApiException(ErrorCode.NOT_FOUND, Constants.Messages.NOT_FOUND_PREFIX + entityLabel);
    }

    /**
     * Returns the error category.
     *
     * @return error code
     */
    public ErrorCode getCode() {
        return code;
    }

    /**
     * Returns the user-facing message.
     *
     * @return Vietnamese detail
     */
    public String getDetail() {
        return getMessage();
    }

    /**
     * Returns the per-item messages.
     *
     * @return unmodifiable map, empty when the error concerns the request as a whole
     */
    public Map<String, String> getErrors() {
        return errors;
    }
}
