package vn.nhom10.smartevent.support;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/**
 * Calls the running API over HTTP as a demo user: logs in once per user through {@code POST /auth/demo-login}
 * (the real login flow, token cached) and sends {@code Authorization: Bearer} on every request. Paths are
 * relative to {@code /api/v1}; a {@code null} user sends no token.
 */
public final class ApiTestClient {

    /** Same acceptance as the FE {@code isoDate} schema: ISO-8601 date-time with {@code Z} or an offset. */
    public static final Pattern ISO_DATE =
            Pattern.compile("^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})$");

    private static final String PREFIX = "/api/v1";
    private static final String LOGIN = PREFIX + "/auth/demo-login";

    private final TestRestTemplate rest;
    private final Map<String, String> tokens = new HashMap<>();

    /**
     * Creates the client.
     *
     * @param rest template bound to the random server port
     */
    public ApiTestClient(TestRestTemplate rest) {
        this.rest = rest;
    }

    /**
     * {@code GET} as {@code userId}.
     *
     * @param userId demo user id or null for anonymous
     * @param path path below {@code /api/v1}, with query string
     * @return response with a JSON body (object, array or ProblemDetail)
     */
    public ResponseEntity<JsonNode> get(String userId, String path) {
        return send(userId, HttpMethod.GET, path, null);
    }

    /**
     * Sends a request with an optional JSON body as {@code userId}.
     *
     * @param userId demo user id or null for anonymous
     * @param method HTTP method
     * @param path path below {@code /api/v1}
     * @param body object serialized as JSON, or null
     * @return response with a JSON body
     */
    public ResponseEntity<JsonNode> send(String userId, HttpMethod method, String path, Object body) {
        final HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (userId != null) {
            headers.setBearerAuth(token(userId));
        }
        return rest.exchange(PREFIX + path, method, new HttpEntity<>(body, headers), JsonNode.class);
    }

    /**
     * Logs {@code userId} in through the public demo-login endpoint (once per client).
     *
     * @param userId seeded user id
     * @return bearer token
     */
    public String token(String userId) {
        return tokens.computeIfAbsent(userId, this::login);
    }

    private String login(String userId) {
        final ResponseEntity<JsonNode> response = rest.postForEntity(LOGIN, Map.of("userId", userId), JsonNode.class);
        assertEquals(HttpStatus.OK, response.getStatusCode(), "demo login of " + userId);
        return Objects.requireNonNull(response.getBody()).get("token").asText();
    }

    /**
     * Asserts the value is a string accepted by the FE {@code isoDate} schema.
     *
     * @param value JSON value
     */
    public static void assertIsoDate(JsonNode value) {
        assertTrue(value.isTextual(), "date must be a string: " + value);
        assertTrue(ISO_DATE.matcher(value.asText()).matches(), "not an ISO date with offset: " + value);
    }

    /**
     * Asserts no property of the object is JSON {@code null} (FE optional fields accept a missing key, not null).
     *
     * @param object JSON object
     */
    public static void assertNoNullFields(JsonNode object) {
        object.properties().forEach(entry -> assertFalse(entry.getValue().isNull(), entry.getKey() + " is null"));
    }

    /**
     * Asserts a ProblemDetail response.
     *
     * @param response response
     * @param status expected status
     * @param detail expected Vietnamese detail
     */
    public static void assertProblem(ResponseEntity<JsonNode> response, HttpStatus status, String detail) {
        assertEquals(status, response.getStatusCode());
        final JsonNode body = Objects.requireNonNull(response.getBody());
        assertEquals(status.value(), body.get("status").asInt());
        assertEquals(detail, body.get("detail").asText());
    }
}
