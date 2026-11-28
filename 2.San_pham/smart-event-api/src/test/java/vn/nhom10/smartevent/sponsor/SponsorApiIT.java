package vn.nhom10.smartevent.sponsor;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static vn.nhom10.smartevent.support.ApiTestClient.assertIsoDate;
import static vn.nhom10.smartevent.support.ApiTestClient.assertNoNullFields;
import static vn.nhom10.smartevent.support.ApiTestClient.assertProblem;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.support.ApiIntegrationTest;

/**
 * Contract of {@code /sponsors}, {@code /sponsorships}, {@code /sponsor-benefits}, {@code /booth-visits} (FE
 * {@code sponsors} mock) with the sponsor scoping of Review Focus #1: {@code u-sponsor} is linked to {@code spn-01}.
 * Each write test updates its own seed row.
 */
class SponsorApiIT extends ApiIntegrationTest {

    private static final String ORGANIZER = "u-organizer";
    private static final String SPONSOR = "u-sponsor";
    private static final List<String> NON_SPONSOR_USERS = List.of("u-vendor", "u-staff", "u-attendee", "u-admin");

    @Autowired
    private JdbcTemplate jdbc;

    private static List<String> texts(JsonNode array, String field) {
        final List<String> values = new ArrayList<>();
        array.forEach(node -> values.add(node.get(field).asText()));
        return values;
    }

    private int auditCount(String userId, String action, String target) {
        return jdbc.queryForObject(
                "select count(*) from audit_log where user_id = ? and action = ? and target = ?",
                Integer.class,
                userId,
                action,
                target);
    }

    @Test
    void sponsors_organizerSeesAll_sponsorOnlyItself() {
        // Given / Arrange
        final String foreignFilter = "/sponsors?sponsorId=spn-02";

        // When / Act
        final ResponseEntity<JsonNode> organizer = api.get(ORGANIZER, "/sponsors");
        final ResponseEntity<JsonNode> filtered = api.get(ORGANIZER, foreignFilter);
        final ResponseEntity<JsonNode> sponsor = api.get(SPONSOR, foreignFilter);

        // Then / Assert
        assertEquals(6, organizer.getBody().size());
        organizer.getBody().forEach(s -> assertNoNullFields(s));
        assertEquals(List.of("spn-02"), texts(filtered.getBody(), "id"));
        assertEquals(List.of("spn-01"), texts(sponsor.getBody(), "id"));
    }

    @Test
    void sponsorById_ownKnownForeignAndUnknown() {
        // Given / Arrange
        final String foreign = "/sponsors/spn-02";

        // When / Act
        final ResponseEntity<JsonNode> own = api.get(SPONSOR, "/sponsors/spn-01");
        final ResponseEntity<JsonNode> foreignResponse = api.get(SPONSOR, foreign);
        final ResponseEntity<JsonNode> unknown = api.get(SPONSOR, "/sponsors/nope");
        final ResponseEntity<JsonNode> organizer = api.get(ORGANIZER, foreign);

        // Then / Assert
        assertEquals(HttpStatus.OK, own.getStatusCode());
        assertProblem(foreignResponse, HttpStatus.NOT_FOUND, "Không tìm thấy nhà tài trợ");
        assertProblem(unknown, HttpStatus.NOT_FOUND, "Không tìm thấy nhà tài trợ");
        assertEquals("spn-02", organizer.getBody().get("id").asText());
    }

    @Test
    void sponsorships_organizerByEvent_sponsorForcedToItsOwn() {
        // Given / Arrange
        final String foreignFilter = "/sponsorships?eventId=e1&sponsorId=spn-02";

        // When / Act
        final ResponseEntity<JsonNode> e1 = api.get(ORGANIZER, "/sponsorships?eventId=e1");
        final ResponseEntity<JsonNode> e2 = api.get(ORGANIZER, "/sponsorships?eventId=e2");
        final ResponseEntity<JsonNode> sponsor = api.get(SPONSOR, foreignFilter);
        final ResponseEntity<JsonNode> sponsorOtherEvent = api.get(SPONSOR, "/sponsorships?eventId=e2");

        // Then / Assert
        assertEquals(6, e1.getBody().size());
        assertEquals(2, e2.getBody().size());
        e1.getBody().forEach(s -> assertNoNullFields(s));
        assertEquals(List.of("ssp-e1-01"), texts(sponsor.getBody(), "id"));
        assertEquals(0, sponsorOtherEvent.getBody().size());
    }

    @Test
    void benefits_sponsorNeverSeesAnotherSponsorsBenefits() {
        // Given / Arrange
        final String foreignSponsor = "/sponsor-benefits?sponsorId=spn-02";
        final String foreignSponsorship = "/sponsor-benefits?sponsorshipId=ssp-e1-02";

        // When / Act
        final ResponseEntity<JsonNode> byForeignSponsor = api.get(SPONSOR, foreignSponsor);
        final ResponseEntity<JsonNode> byForeignSponsorship = api.get(SPONSOR, foreignSponsorship);
        final ResponseEntity<JsonNode> organizerE2 = api.get(ORGANIZER, "/sponsor-benefits?eventId=e2");
        final ResponseEntity<JsonNode> organizerBySponsorship = api.get(ORGANIZER, foreignSponsorship);

        // Then / Assert
        assertEquals(5, byForeignSponsor.getBody().size());
        byForeignSponsor.getBody().forEach(b -> {
            assertNoNullFields(b);
            assertEquals("ssp-e1-01", b.get("sponsorshipId").asText());
            assertTrue(b.get("done").isBoolean());
        });
        assertEquals(0, byForeignSponsorship.getBody().size());
        assertEquals(7, organizerE2.getBody().size());
        assertEquals(4, organizerBySponsorship.getBody().size());
    }

    @Test
    void boothVisits_sponsorForcedToItsOwnAndFilterableByEvent() {
        // Given / Arrange
        final String foreignFilter = "/booth-visits?sponsorId=spn-02";

        // When / Act
        final ResponseEntity<JsonNode> sponsor = api.get(SPONSOR, foreignFilter);
        final ResponseEntity<JsonNode> sponsorE1 = api.get(SPONSOR, "/booth-visits?eventId=e1");
        final ResponseEntity<JsonNode> sponsorE2 = api.get(SPONSOR, "/booth-visits?eventId=e2");
        final ResponseEntity<JsonNode> organizerOther = api.get(ORGANIZER, foreignFilter);
        final ResponseEntity<JsonNode> organizerAll = api.get(ORGANIZER, "/booth-visits");

        // Then / Assert
        assertEquals(20, sponsor.getBody().size());
        sponsor.getBody().forEach(v -> {
            assertNoNullFields(v);
            assertEquals("spn-01", v.get("sponsorId").asText());
            assertIsoDate(v.get("at"));
        });
        assertEquals(20, sponsorE1.getBody().size());
        assertEquals(0, sponsorE2.getBody().size(), "visits of e1 attendees are not visible when scoped to e2");
        assertEquals(17, organizerOther.getBody().size());
        assertEquals(90, organizerAll.getBody().size());
    }

    @Test
    void reads_vendorStaffAttendeeAndAdmin_areForbidden() {
        // Given / Arrange
        final List<String> paths = List.of("/sponsors", "/sponsorships", "/sponsor-benefits", "/booth-visits");

        // When / Act / Then / Assert
        for (String user : NON_SPONSOR_USERS) {
            for (String path : paths) {
                assertEquals(HttpStatus.FORBIDDEN, api.get(user, path).getStatusCode(), user + " " + path);
            }
        }
    }

    @Test
    void updateStage_organizerMovesToAnyStage_andAuditsWithTheMockLabel() {
        // Given / Arrange
        final String id = "ssp-e1-06";

        // When / Act
        final ResponseEntity<JsonNode> response =
                api.send(ORGANIZER, HttpMethod.PATCH, "/sponsorships/" + id + "/stage", Map.of("stage", "paid"));

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("paid", response.getBody().get("stage").asText());
        assertEquals(id, response.getBody().get("id").asText());
        assertEquals("paid", jdbc.queryForObject("select stage from sponsorship where id = ?", String.class, id));
        assertEquals(1, auditCount(ORGANIZER, "Cập nhật giai đoạn tài trợ", id));
    }

    @Test
    void updateStage_unknownBadBodyOrNonOrganizer_isRejectedWithoutChange() {
        // Given / Arrange
        final String id = "ssp-e1-05";
        final String path = "/sponsorships/" + id + "/stage";

        // When / Act
        final ResponseEntity<JsonNode> unknown =
                api.send(ORGANIZER, HttpMethod.PATCH, "/sponsorships/nope/stage", Map.of("stage", "paid"));
        final ResponseEntity<JsonNode> missing = api.send(ORGANIZER, HttpMethod.PATCH, path, Map.of());
        final ResponseEntity<JsonNode> badCode = api.send(ORGANIZER, HttpMethod.PATCH, path, Map.of("stage", "won"));
        final ResponseEntity<JsonNode> sponsor = api.send(SPONSOR, HttpMethod.PATCH, path, Map.of("stage", "paid"));
        final ResponseEntity<JsonNode> admin = api.send("u-admin", HttpMethod.PATCH, path, Map.of("stage", "paid"));

        // Then / Assert
        assertProblem(unknown, HttpStatus.NOT_FOUND, "Không tìm thấy gói tài trợ");
        assertProblem(missing, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        assertEquals(
                "Vui lòng chọn giai đoạn",
                missing.getBody().get("errors").get("stage").asText());
        assertProblem(badCode, HttpStatus.BAD_REQUEST, "Dữ liệu gửi lên không hợp lệ");
        assertEquals(HttpStatus.FORBIDDEN, sponsor.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, admin.getStatusCode());
        assertEquals(
                "negotiating", jdbc.queryForObject("select stage from sponsorship where id = ?", String.class, id));
        assertEquals(0, auditCount(ORGANIZER, "Cập nhật giai đoạn tài trợ", id));
    }

    @Test
    void updateBenefit_organizerTogglesDone_andAuditsWithTheMockLabel() {
        // Given / Arrange
        final String id = "sb-e1-01-4";

        // When / Act
        final ResponseEntity<JsonNode> response =
                api.send(ORGANIZER, HttpMethod.PATCH, "/sponsor-benefits/" + id, Map.of("done", true));

        // Then / Assert
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getBody().get("done").asBoolean());
        assertEquals(id, response.getBody().get("id").asText());
        assertEquals(
                Boolean.TRUE, jdbc.queryForObject("select done from sponsor_benefit where id = ?", Boolean.class, id));
        assertEquals(1, auditCount(ORGANIZER, "Cập nhật quyền lợi tài trợ", id));
    }

    @Test
    void updateBenefit_unknownBadBodyOrNonOrganizer_isRejectedWithoutChange() {
        // Given / Arrange
        final String id = "sb-e1-02-4";
        final String path = "/sponsor-benefits/" + id;

        // When / Act
        final ResponseEntity<JsonNode> unknown =
                api.send(ORGANIZER, HttpMethod.PATCH, "/sponsor-benefits/nope", Map.of("done", true));
        final ResponseEntity<JsonNode> missing = api.send(ORGANIZER, HttpMethod.PATCH, path, Map.of());
        final ResponseEntity<JsonNode> sponsor = api.send(SPONSOR, HttpMethod.PATCH, path, Map.of("done", true));
        final ResponseEntity<JsonNode> admin = api.send("u-admin", HttpMethod.PATCH, path, Map.of("done", true));

        // Then / Assert
        assertProblem(unknown, HttpStatus.NOT_FOUND, "Không tìm thấy quyền lợi");
        assertProblem(missing, HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ");
        assertEquals(
                "Vui lòng chọn trạng thái quyền lợi",
                missing.getBody().get("errors").get("done").asText());
        assertEquals(HttpStatus.FORBIDDEN, sponsor.getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, admin.getStatusCode());
        assertEquals(
                Boolean.FALSE, jdbc.queryForObject("select done from sponsor_benefit where id = ?", Boolean.class, id));
        assertEquals(0, auditCount(ORGANIZER, "Cập nhật quyền lợi tài trợ", id));
    }
}
