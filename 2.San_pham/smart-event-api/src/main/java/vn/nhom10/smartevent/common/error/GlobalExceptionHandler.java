package vn.nhom10.smartevent.common.error;

import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import org.hibernate.exception.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.context.MessageSourceResolvable;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import vn.nhom10.smartevent.common.Constants;

/**
 * Renders errors as RFC 9457 {@link ProblemDetail} ({@code type} = {@code about:blank}).
 *
 * <p>{@link ApiException} keeps its Vietnamese detail and mapped status; bean-validation failures become
 * 400 with an extra {@code errors: {field: message}} property. Standard Spring MVC exceptions are handled
 * by {@link ResponseEntityExceptionHandler}, so they are also returned as {@code ProblemDetail}.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static final String SQLSTATE_UNIQUE = "23505";
    private static final String SQLSTATE_FOREIGN_KEY = "23503";
    private static final String BEARER_CHALLENGE = "Bearer";
    private static final int MAX_ECHOED_VALUE = 50;

    /**
     * Maps a business exception to its status and detail; per-item messages, if any, become {@code errors}.
     *
     * @param ex business exception
     * @return problem response
     */
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ProblemDetail> handleApiException(ApiException ex) {
        final ProblemDetail body = ProblemDetail.forStatusAndDetail(ex.getCode().status(), ex.getDetail());
        if (!ex.getErrors().isEmpty()) {
            body.setProperty(Constants.ProblemProperties.ERRORS, ex.getErrors());
        }
        return ResponseEntity.status(ex.getCode().status()).body(body);
    }

    /**
     * Maps unique (23505) and foreign-key (23503) violations to 409; any other integrity failure
     * (NOT NULL, CHECK, too long, ...) is a server-side bug and takes the 500 path.
     *
     * @param ex persistence exception
     * @return problem response
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ProblemDetail> handleDataIntegrity(DataIntegrityViolationException ex) {
        final String sqlState = sqlState(ex);
        if (!SQLSTATE_UNIQUE.equals(sqlState) && !SQLSTATE_FOREIGN_KEY.equals(sqlState)) {
            return handleUnexpected(ex);
        }
        LOG.warn("Data conflict (SQLState {}, constraint {})", sqlState, constraintName(ex));
        final ProblemDetail body =
                ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, Constants.Messages.DATA_CONFLICT);
        return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
    }

    /**
     * Maps a method-security denial ({@code @PreAuthorize}) to 403 instead of the 500 catch-all.
     *
     * @param ex access denial
     * @return problem response
     */
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ProblemDetail> handleAccessDenied(AccessDeniedException ex) {
        final ProblemDetail body = ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, Constants.Messages.FORBIDDEN);
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(body);
    }

    /**
     * Maps an authentication failure raised inside a controller to 401 instead of the 500 catch-all, with the
     * same {@code WWW-Authenticate: Bearer} challenge as the filter-level 401.
     *
     * @param ex authentication failure
     * @return problem response
     */
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ProblemDetail> handleAuthentication(AuthenticationException ex) {
        final ProblemDetail body =
                ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, Constants.Messages.UNAUTHENTICATED);
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .header(HttpHeaders.WWW_AUTHENTICATE, BEARER_CHALLENGE)
                .body(body);
    }

    /**
     * Last-resort handler: logs the cause server-side and returns a generic 500 without internals.
     *
     * @param ex unexpected exception
     * @return problem response
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex) {
        LOG.error("Unhandled exception", ex);
        final ProblemDetail body =
                ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, Constants.Messages.INTERNAL_ERROR);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        final ProblemDetail body =
                ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, Constants.Messages.MALFORMED_BODY);
        return handleExceptionInternal(ex, body, headers, HttpStatus.BAD_REQUEST, request);
    }

    /**
     * A query/path parameter that cannot be converted (unknown enum code, non-numeric number, ...) becomes 400
     * with detail {@code "Giá trị không hợp lệ: <value>"}; the echoed value is cut to {@value #MAX_ECHOED_VALUE}
     * characters so a huge parameter is not reflected back.
     */
    @Override
    protected ResponseEntity<Object> handleTypeMismatch(
            TypeMismatchException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        final String value = String.valueOf(ex.getValue());
        final String echoed = value.length() > MAX_ECHOED_VALUE ? value.substring(0, MAX_ECHOED_VALUE) : value;
        final ProblemDetail body = ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST, Constants.Messages.INVALID_VALUE_PREFIX + echoed);
        return handleExceptionInternal(ex, body, headers, HttpStatus.BAD_REQUEST, request);
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        final ProblemDetail body = ex.getBody();
        body.setDetail(Constants.Messages.VALIDATION_FAILED);
        body.setProperty(Constants.ProblemProperties.ERRORS, fieldErrors(ex));
        return handleExceptionInternal(ex, body, headers, status, request);
    }

    /**
     * A constraint on a controller parameter itself (e.g. {@code @Size} on a {@code @RequestBody} list) becomes 400
     * whose detail is the first constraint's Vietnamese message, instead of Spring's English default.
     */
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
            HandlerMethodValidationException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        final String detail = ex.getAllErrors().stream()
                .map(MessageSourceResolvable::getDefaultMessage)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(Constants.Messages.VALIDATION_FAILED);
        final ProblemDetail body = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail);
        return handleExceptionInternal(ex, body, headers, HttpStatus.BAD_REQUEST, request);
    }

    /** SQLState of the first {@link SQLException} in the cause chain, or null. */
    private static String sqlState(Throwable ex) {
        for (Throwable t = ex; t != null; t = t.getCause()) {
            if (t instanceof SQLException sql) {
                return sql.getSQLState();
            }
        }
        return null;
    }

    /** Constraint name reported by Hibernate, or null when unknown. */
    private static String constraintName(Throwable ex) {
        for (Throwable t = ex; t != null; t = t.getCause()) {
            if (t instanceof ConstraintViolationException cve) {
                return cve.getConstraintName();
            }
        }
        return null;
    }

    /** First message per field, in the order the validator reported them. */
    private static Map<String, String> fieldErrors(MethodArgumentNotValidException ex) {
        return ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(
                        FieldError::getField,
                        error ->
                                Objects.requireNonNullElse(error.getDefaultMessage(), Constants.Messages.INVALID_VALUE),
                        (first, ignored) -> first,
                        LinkedHashMap::new));
    }
}
