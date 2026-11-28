package vn.nhom10.smartevent.common.error;

import org.springframework.http.HttpStatus;

/** Business error categories and the HTTP status each one maps to. */
public enum ErrorCode {
    /** Invalid input. */
    VALIDATION(HttpStatus.BAD_REQUEST),
    /** Missing or invalid authentication. */
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED),
    /** Authenticated but not allowed. */
    FORBIDDEN(HttpStatus.FORBIDDEN),
    /** Entity does not exist (or is outside the caller's scope). */
    NOT_FOUND(HttpStatus.NOT_FOUND),
    /** Business rule conflict, e.g. sold out or sale window closed. */
    CONFLICT(HttpStatus.CONFLICT);

    private final HttpStatus status;

    ErrorCode(HttpStatus status) {
        this.status = status;
    }

    /**
     * Returns the HTTP status for this error.
     *
     * @return HTTP status
     */
    public HttpStatus status() {
        return status;
    }
}
