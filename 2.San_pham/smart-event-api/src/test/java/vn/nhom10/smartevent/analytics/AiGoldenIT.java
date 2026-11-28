package vn.nhom10.smartevent.analytics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Clock;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeSet;
import java.util.stream.Stream;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import vn.nhom10.smartevent.common.time.DateRanges;
import vn.nhom10.smartevent.support.ApiTestClient;
import vn.nhom10.smartevent.support.PostgresIntegrationTest;
import vn.nhom10.smartevent.system.DemoDataLoader;

/**
 * Golden parity with the FE simulators ({@code src/simulators/ai.ts}): {@code ai-golden.json} is written by
 * {@code npm run export-ai-golden} from the same seed as {@code seed/seed.json}. The seed is loaded unshifted (load
 * instant = its {@code builtAt}) with the business clock fixed there, then every REST answer must equal the FE output:
 * strings exactly, numbers within 1e-9, timestamps as instants (the FE writes millis, Jackson does not).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(AiGoldenIT.SeedClockConfig.class)
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class AiGoldenIT extends PostgresIntegrationTest {

    private static final ObjectMapper JSON = new ObjectMapper();
    private static final JsonNode GOLDEN = readResource("/ai-golden.json");
    private static final JsonNode SEED = readResource("/seed/seed.json");
    private static final Instant BUILT_AT = Instant.parse(GOLDEN.get("builtAt").asText());
    private static final String ORGANIZER = "u-organizer";
    private static final double NUMBER_TOLERANCE = 1e-9;

    @Autowired
    private DemoDataLoader loader;

    @Autowired
    private TestRestTemplate rest;

    @Autowired
    private AiService aiService;

    @Autowired
    private ObjectMapper appJson;

    private ApiTestClient api;

    /** Business clock stuck at the seed's {@code builtAt}. */
    @TestConfiguration(proxyBeanMethods = false)
    static class SeedClockConfig {

        @Bean
        @Primary
        Clock seedClock() {
            return Clock.fixed(BUILT_AT, DateRanges.ZONE);
        }
    }

    private static JsonNode readResource(String path) {
        try (InputStream in = AiGoldenIT.class.getResourceAsStream(path)) {
            return JSON.readTree(in);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @BeforeAll
    void loadUnshiftedSeed() {
        loader.load(DateRanges.localDate(BUILT_AT), BUILT_AT);
        api = new ApiTestClient(rest);
    }

    @AfterAll
    void clearSeed() {
        loader.clear();
    }

    private JsonNode ok(ResponseEntity<JsonNode> response) {
        assertEquals(HttpStatus.OK, response.getStatusCode(), () -> String.valueOf(response.getBody()));
        return response.getBody();
    }

    @Test
    void golden_wasExportedFromTheSharedSeed() {
        // Given / Arrange
        final JsonNode seed = readResource("/seed/seed.json");

        // When / Act
        final String seedBuiltAt = seed.get("builtAt").asText();

        // Then / Assert
        assertEquals(seedBuiltAt, GOLDEN.get("builtAt").asText(), "re-run npm run export-ai-golden");
    }

    Stream<Arguments> forecastCases() {
        return fields(GOLDEN.get("forecast"));
    }

    @ParameterizedTest(name = "forecast {0}")
    @MethodSource("forecastCases")
    void forecast_matchesFe(String eventId, JsonNode expected) {
        // Given / Arrange
        final String path = "/ai/forecast?eventId=" + eventId;

        // When / Act
        final JsonNode actual = ok(api.get(ORGANIZER, path));

        // Then / Assert
        assertTrue(expected.size() > 0);
        assertSameJson(expected, actual, "forecast." + eventId);
    }

    Stream<Arguments> recommendationCases() {
        final List<Arguments> cases = new ArrayList<>();
        GOLDEN.get("recommendations")
                .forEach(c -> cases.add(Arguments.of(
                        c.get("attendeeId").asText(), c.get("limit").asInt(), c.get("result"))));
        return cases.stream();
    }

    /**
     * Recommendations are attendee-only (always the caller's own), so a golden case is fetched over REST as the seed
     * user linked to that attendee. The seed links a user to {@code att-demo} only; the other golden attendees have no
     * login, so their cases call {@link AiService} directly and serialize with the application's ObjectMapper (the
     * same one the REST layer uses).
     */
    @ParameterizedTest(name = "recommendations {0} limit {1}")
    @MethodSource("recommendationCases")
    void recommendations_matchFe(String attendeeId, int limit, JsonNode expected) {
        // Given / Arrange
        final Optional<String> linkedUser = userLinkedTo(attendeeId);
        final String path = "/ai/recommendations?attendeeId=" + attendeeId + "&limit=" + limit;

        // When / Act
        final JsonNode actual = linkedUser.isPresent()
                ? ok(api.get(linkedUser.get(), path))
                : appJson.valueToTree(aiService.recommendations(attendeeId, limit));

        // Then / Assert
        assertSameJson(expected, actual, "recommendations." + attendeeId);
    }

    @Test
    void recommendations_goldenCoversALinkedAttendeeOverRest() {
        // Given / Arrange
        final List<String> attendeeIds = new ArrayList<>();
        GOLDEN.get("recommendations")
                .forEach(c -> attendeeIds.add(c.get("attendeeId").asText()));

        // When / Act
        final long overRest =
                attendeeIds.stream().filter(id -> userLinkedTo(id).isPresent()).count();

        // Then / Assert
        assertTrue(overRest > 0, "at least one golden recommendation case must go through the REST endpoint");
    }

    private static Optional<String> userLinkedTo(String attendeeId) {
        for (final JsonNode user : SEED.get("db").get("users")) {
            if (attendeeId.equals(user.path("attendeeId").asText(null))) {
                return Optional.of(user.get("id").asText());
            }
        }
        return Optional.empty();
    }

    Stream<Arguments> staffingCases() {
        return fields(GOLDEN.get("staffing"));
    }

    @ParameterizedTest(name = "staffing {0}")
    @MethodSource("staffingCases")
    void staffing_matchesFe(String eventId, JsonNode expected) {
        // Given / Arrange
        final String path = "/ai/staffing?eventId=" + eventId;

        // When / Act
        final JsonNode actual = ok(api.get(ORGANIZER, path));

        // Then / Assert
        assertTrue(expected.size() > 0);
        assertSameJson(expected, actual, "staffing." + eventId);
    }

    Stream<Arguments> feedbackSummaryCases() {
        return fields(GOLDEN.get("feedbackSummary"));
    }

    @ParameterizedTest(name = "feedback summary {0}")
    @MethodSource("feedbackSummaryCases")
    void feedbackSummary_matchesFe(String eventId, JsonNode expected) {
        // Given / Arrange
        final String path = "/ai/feedback-summary?eventId=" + eventId;

        // When / Act
        final JsonNode actual = ok(api.get(ORGANIZER, path));

        // Then / Assert
        assertSameJson(expected, actual, "feedbackSummary." + eventId);
    }

    Stream<Arguments> chatCases() {
        final String eventId = GOLDEN.get("chat").get("eventId").asText();
        final List<Arguments> cases = new ArrayList<>();
        GOLDEN.get("chat")
                .get("cases")
                .forEach(c -> cases.add(Arguments.of(
                        eventId, c.get("question").asText(), c.get("answer").asText())));
        return cases.stream();
    }

    @ParameterizedTest(name = "chat {1}")
    @MethodSource("chatCases")
    void chat_matchesFe(String eventId, String question, String expected) {
        // Given / Arrange
        final Map<String, String> body = Map.of("eventId", eventId, "question", question);

        // When / Act
        final JsonNode actual = ok(api.send(ORGANIZER, HttpMethod.POST, "/ai/chat", body));

        // Then / Assert
        assertEquals(expected, actual.get("answer").asText());
    }

    private static Stream<Arguments> fields(JsonNode object) {
        final List<Arguments> cases = new ArrayList<>();
        object.fields().forEachRemaining(e -> cases.add(Arguments.of(e.getKey(), e.getValue())));
        return cases.stream();
    }

    private static void assertSameJson(JsonNode expected, JsonNode actual, String path) {
        if (expected.isObject() && actual.isObject()) {
            final TreeSet<String> expectedNames = new TreeSet<>();
            final TreeSet<String> actualNames = new TreeSet<>();
            expected.fieldNames().forEachRemaining(expectedNames::add);
            actual.fieldNames().forEachRemaining(actualNames::add);
            assertEquals(expectedNames, actualNames, path + ": fields");
            expectedNames.forEach(n -> assertSameJson(expected.get(n), actual.get(n), path + "." + n));
        } else if (expected.isArray() && actual.isArray()) {
            assertEquals(expected.size(), actual.size(), path + ": length");
            for (int i = 0; i < expected.size(); i++) {
                assertSameJson(expected.get(i), actual.get(i), path + "[" + i + "]");
            }
        } else if (expected.isNumber() && actual.isNumber()) {
            assertEquals(expected.asDouble(), actual.asDouble(), NUMBER_TOLERANCE, path);
        } else if (expected.isTextual() && actual.isTextual()) {
            final Optional<Instant> expectedInstant = instant(expected.asText());
            if (expectedInstant.isPresent()) {
                assertEquals(expectedInstant, instant(actual.asText()), path);
            } else {
                assertEquals(expected.asText(), actual.asText(), path);
            }
        } else if (!expected.equals(actual)) {
            fail(path + ": expected " + expected + " but was " + actual);
        }
    }

    private static Optional<Instant> instant(String text) {
        try {
            return Optional.of(Instant.parse(text));
        } catch (DateTimeParseException e) {
            return Optional.empty();
        }
    }
}
