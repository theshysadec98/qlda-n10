package vn.nhom10.smartevent.iot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static vn.nhom10.smartevent.support.ApiTestClient.assertIsoDate;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.support.ApiIntegrationTest;
import vn.nhom10.smartevent.support.FixedClockConfig;

/**
 * Contract of {@code /devices}, {@code /zones}, {@code /readings} (FE {@code iot} mock). Every ingest test uses its
 * own seed device so the tests do not depend on each other: dev-e1-04 (offline), dev-e1-08 (warning), dev-e1-13
 * (trim), dev-e1-10 (older reading), dev-e1-14 (rejected batch), dev-e1-02 (duplicates).
 */
class IotApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";

    @Autowired
    private JdbcTemplate jdbc;

    private static Map<String, Object> reading(String deviceId, String zoneId, Instant at, Integer people) {
        final Map<String, Object> body = new LinkedHashMap<>();
        body.put("deviceId", deviceId);
        body.put("zoneId", zoneId);
        body.put("at", at.toString());
        body.put("people", people);
        return body;
    }

    private ResponseEntity<JsonNode> ingest(String user, List<Map<String, Object>> readings) {
        return api.send(user, HttpMethod.POST, "/readings", readings);
    }

    private Instant lastSeen(String deviceId) {
        return Instant.parse(api.get(ORGANIZER, "/devices/" + deviceId)
                .getBody()
                .get("lastSeen")
                .asText());
    }

    private String status(String deviceId) {
        return api.get(ORGANIZER, "/devices/" + deviceId)
                .getBody()
                .get("status")
                .asText();
    }

    private int readingCount(String deviceId) {
        return jdbc.queryForObject("select count(*) from reading where device_id = ?", Integer.class, deviceId);
    }

    @Test
    void devicesAndZones_areFilteredInFeShape() {
        // Given / Arrange
        final String byZone = "/devices?eventId=e1&zoneId=z-e1-01";

        // When / Act
        final ResponseEntity<JsonNode> all = api.get(ORGANIZER, "/devices?eventId=e1");
        final ResponseEntity<JsonNode> inZone = api.get(ORGANIZER, byZone);
        final ResponseEntity<JsonNode> zones = api.get(ORGANIZER, "/zones?eventId=e1");
        final ResponseEntity<JsonNode> device = api.get(ORGANIZER, "/devices/dev-e1-04");
        final ResponseEntity<JsonNode> missing = api.get(ORGANIZER, "/devices/nope");

        // Then / Assert
        assertEquals(14, all.getBody().size());
        all.getBody().forEach(d -> {
            assertNoNullFields(d);
            assertIsoDate(d.get("lastSeen"));
        });
        assertEquals(3, inZone.getBody().size());
        assertEquals(6, zones.getBody().size());
        zones.getBody().forEach(z -> assertTrue(z.get("w").isNumber()));
        assertEquals("beacon", device.getBody().get("kind").asText());
        assertProblem(missing, HttpStatus.NOT_FOUND, "Không tìm thấy thiết bị");
    }

    @Test
    void readings_areFilteredByZoneAndOmitUnmeasuredFields() {
        // Given / Arrange
        final String path = "/readings?eventId=e1&zoneId=z-e1-02";

        // When / Act
        final ResponseEntity<JsonNode> response = api.get(ORGANIZER, path);
        final ResponseEntity<JsonNode> noEvent = api.get(ORGANIZER, "/readings");

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getBody().size() > 0);
        response.getBody().forEach(r -> {
            assertNoNullFields(r);
            assertIsoDate(r.get("at"));
            assertEquals("z-e1-02", r.get("zoneId").asText());
        });
        assertEquals(HttpStatus.BAD_REQUEST, noEvent.getStatusCode());
    }

    @Test
    void ingest_offlineDevice_comesBackOnlineWithLastSeenAndTheZoneOfTheDevice() {
        // Given / Arrange
        final Instant at = lastSeen("dev-e1-04").plusSeconds(3600);
        final int auditBefore = jdbc.queryForObject("select count(*) from audit_log", Integer.class);

        // When / Act
        final ResponseEntity<JsonNode> response =
                ingest("u-staff", List.of(reading("dev-e1-04", "z-client-lies", at, 3)));

        // Then / Assert
        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        assertEquals("online", status("dev-e1-04"));
        assertEquals(at, lastSeen("dev-e1-04"));
        assertEquals(
                "z-e1-04",
                jdbc.queryForObject(
                        "select zone_id from reading where device_id = 'dev-e1-04' order by at desc limit 1",
                        String.class));
        assertEquals(
                auditBefore,
                jdbc.queryForObject("select count(*) from audit_log", Integer.class),
                "ingest writes no audit");
    }

    @Test
    void ingest_warningDevice_keepsItsStatus() {
        // Given / Arrange
        final Instant at = lastSeen("dev-e1-08").plusSeconds(60);

        // When / Act
        final ResponseEntity<JsonNode> response = ingest(ORGANIZER, List.of(reading("dev-e1-08", null, at, 4)));

        // Then / Assert
        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        assertEquals("warning", status("dev-e1-08"));
        assertEquals(at, lastSeen("dev-e1-08"));
    }

    @Test
    void ingest_olderReading_neverMovesLastSeenBack() {
        // Given / Arrange
        final Instant before = lastSeen("dev-e1-10");

        // When / Act
        final ResponseEntity<JsonNode> response =
                ingest("u-admin", List.of(reading("dev-e1-10", null, before.minusSeconds(86_400), 1)));

        // Then / Assert
        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        assertEquals(before, lastSeen("dev-e1-10"));
    }

    @Test
    void ingest_duplicateDeviceAndTime_isIgnored() {
        // Given / Arrange
        final Instant at = lastSeen("dev-e1-02").plusSeconds(10);
        ingest(ORGANIZER, List.of(reading("dev-e1-02", null, at, 5)));
        final int afterFirst = readingCount("dev-e1-02");

        // When / Act
        final ResponseEntity<JsonNode> again =
                ingest(ORGANIZER, List.of(reading("dev-e1-02", null, at, 99), reading("dev-e1-02", null, at, 98)));

        // Then / Assert
        assertEquals(HttpStatus.NO_CONTENT, again.getStatusCode());
        assertEquals(afterFirst, readingCount("dev-e1-02"));
        assertEquals(
                5,
                jdbc.queryForObject(
                        "select people from reading where device_id = 'dev-e1-02' and at = ?::timestamptz",
                        Integer.class,
                        at.toString()));
    }

    @Test
    void ingest_manyReadings_keepsOnlyTheNewest60OfThatDevice() {
        // Given / Arrange
        final Instant start = lastSeen("dev-e1-13").plusSeconds(1);
        final List<Map<String, Object>> batch = new ArrayList<>();
        IntStream.range(0, 50).forEach(i -> batch.add(reading("dev-e1-13", null, start.plusSeconds(i), i)));
        final int otherBefore = readingCount("dev-e1-01");

        // When / Act
        final ResponseEntity<JsonNode> response = ingest(ORGANIZER, batch);

        // Then / Assert
        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        assertEquals(60, readingCount("dev-e1-13"));
        assertEquals(start.plusSeconds(49), lastSeen("dev-e1-13"));
        assertEquals(otherBefore, readingCount("dev-e1-01"));
    }

    @Test
    void ingest_unknownDeviceOrBadReading_rejectsTheWholeBatch() {
        // Given / Arrange
        final Instant at = lastSeen("dev-e1-14").plusSeconds(5);
        final int before = readingCount("dev-e1-14");

        // When / Act
        final ResponseEntity<JsonNode> unknown =
                ingest(ORGANIZER, List.of(reading("dev-e1-14", null, at, 1), reading("dev-nope", null, at, 1)));
        final ResponseEntity<JsonNode> negative = ingest(ORGANIZER, List.of(reading("dev-e1-14", null, at, -3)));
        final ResponseEntity<JsonNode> noDevice = ingest(ORGANIZER, List.of(reading(null, null, at, 3)));
        final ResponseEntity<JsonNode> nullElement = ingest(ORGANIZER, Collections.singletonList(null));
        final ResponseEntity<JsonNode> future =
                ingest(ORGANIZER, List.of(reading("dev-e1-14", null, FixedClockConfig.NOW.plusSeconds(600), 1)));

        // Then / Assert
        assertProblem(unknown, HttpStatus.BAD_REQUEST, "Thiết bị không tồn tại");
        assertProblem(negative, HttpStatus.BAD_REQUEST, "Số người không được âm");
        assertProblem(noDevice, HttpStatus.BAD_REQUEST, "Vui lòng chọn thiết bị");
        assertProblem(nullElement, HttpStatus.BAD_REQUEST, "Bản ghi cảm biến không hợp lệ");
        assertProblem(future, HttpStatus.BAD_REQUEST, "Thời điểm đo không được ở tương lai");
        assertEquals(before, readingCount("dev-e1-14"));
    }

    @Test
    void permissions_followTheRolesThatMayViewIot() {
        // Given / Arrange
        final List<String> reads = List.of("/devices", "/devices/dev-e1-01", "/zones", "/readings?eventId=e1");

        // When / Act / Then / Assert
        for (String user : List.of("u-admin", "u-staff")) {
            for (String path : reads) {
                assertEquals(HttpStatus.OK, api.get(user, path).getStatusCode(), user + " " + path);
            }
        }
        for (String user : List.of("u-attendee", "u-sponsor", "u-vendor")) {
            for (String path : reads) {
                assertEquals(HttpStatus.FORBIDDEN, api.get(user, path).getStatusCode(), user + " " + path);
            }
            assertEquals(HttpStatus.FORBIDDEN, ingest(user, List.of()).getStatusCode(), user + " ingest");
        }
    }
}
