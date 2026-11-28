package vn.nhom10.smartevent.system;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.nhom10.smartevent.common.time.DateRanges;
import vn.nhom10.smartevent.support.FixedClockConfig;
import vn.nhom10.smartevent.support.PostgresIntegrationTest;

@Import(FixedClockConfig.class)
class DemoDataLoaderIT extends PostgresIntegrationTest {

    private static final LocalDate TODAY = LocalDate.of(2027, 3, 5);

    /** Independent of SeedTables: top-level seed collection to table. */
    private static final Map<String, String> ROOT_TABLES = new LinkedHashMap<>();

    private static JsonNode seedDb;

    static {
        ROOT_TABLES.put("users", "app_user");
        ROOT_TABLES.put("events", "event");
        ROOT_TABLES.put("milestones", "milestone");
        ROOT_TABLES.put("planTasks", "plan_task");
        ROOT_TABLES.put("rooms", "room");
        ROOT_TABLES.put("speakers", "speaker");
        ROOT_TABLES.put("sessions", "session");
        ROOT_TABLES.put("attendees", "attendee");
        ROOT_TABLES.put("ticketTypes", "ticket_type");
        ROOT_TABLES.put("discountCodes", "discount_code");
        ROOT_TABLES.put("orders", "purchase_order");
        ROOT_TABLES.put("tickets", "ticket");
        ROOT_TABLES.put("checkIns", "check_in");
        ROOT_TABLES.put("staff", "staff");
        ROOT_TABLES.put("shifts", "shift");
        ROOT_TABLES.put("vendors", "vendor");
        ROOT_TABLES.put("vendorContracts", "vendor_contract");
        ROOT_TABLES.put("vendorDeliveries", "vendor_delivery");
        ROOT_TABLES.put("sponsors", "sponsor");
        ROOT_TABLES.put("sponsorships", "sponsorship");
        ROOT_TABLES.put("sponsorBenefits", "sponsor_benefit");
        ROOT_TABLES.put("boothVisits", "booth_visit");
        ROOT_TABLES.put("budgetItems", "budget_item");
        ROOT_TABLES.put("incomes", "income");
        ROOT_TABLES.put("feedback", "feedback");
        ROOT_TABLES.put("zones", "zone");
        ROOT_TABLES.put("devices", "device");
        ROOT_TABLES.put("readings", "reading");
        ROOT_TABLES.put("auditLogs", "audit_log");
    }

    @Autowired
    private DemoDataLoader loader;

    @Autowired
    private JdbcTemplate jdbc;

    @BeforeAll
    static void readSeed() throws IOException {
        try (InputStream in = DemoDataLoaderIT.class.getResourceAsStream("/seed/seed.json")) {
            seedDb = new ObjectMapper().readTree(in).get("db");
        }
    }

    @AfterEach
    void cleanUp() {
        loader.clear();
    }

    private int count(String sql, Object... args) {
        Integer value = jdbc.queryForObject(sql, Integer.class, args);
        return value == null ? 0 : value;
    }

    private Instant instant(String sql) {
        return jdbc.queryForObject(sql, Timestamp.class).toInstant();
    }

    @Test
    void load_insertsEveryDocumentAndTheDemoFixtures() {
        // Given / Arrange - empty database

        // When / Act
        loader.load(TODAY, FixedClockConfig.NOW);

        // Then / Assert
        assertEquals(300, count("select count(*) from attendee where event_id = ?", "e1"));
        assertEquals(
                "valid", jdbc.queryForObject("select status from ticket where code = ?", String.class, "VTS-DEMO-01"));
        assertEquals(1, count("select count(*) from discount_code where code = ?", "TECH20"));
        ROOT_TABLES.forEach((collection, table) ->
                assertEquals(seedDb.get(collection).size(), count("select count(*) from " + table), table));
        assertEquals(TODAY, loader.seededOn().orElseThrow());
    }

    @Test
    void load_populatesChildTablesFromNestedArrays() {
        // Given / Arrange
        int items = 0;
        int ratings = 0;
        int schedule = 0;
        for (JsonNode order : seedDb.get("orders")) {
            items += order.get("items").size();
        }
        for (JsonNode feedback : seedDb.get("feedback")) {
            ratings += feedback.get("sessionRatings").size();
        }
        for (JsonNode attendee : seedDb.get("attendees")) {
            schedule += attendee.get("scheduleSessionIds").size();
        }

        // When / Act
        loader.load(TODAY, FixedClockConfig.NOW);

        // Then / Assert
        assertEquals(items, count("select count(*) from order_item"));
        assertEquals(ratings, count("select count(*) from feedback_session_rating"));
        assertEquals(schedule, count("select count(*) from attendee_schedule"));
        assertTrue(count("select count(*) from session_speaker") > 0);
        assertTrue(count("select count(*) from attendee_interest") > 0);
    }

    @Test
    void load_twiceYieldsTheSameCounts() {
        // Given / Arrange
        loader.load(TODAY, FixedClockConfig.NOW);
        int attendees = count("select count(*) from attendee");
        int tickets = count("select count(*) from ticket");
        int readings = count("select count(*) from reading");

        // When / Act
        loader.load(TODAY, FixedClockConfig.NOW);

        // Then / Assert
        assertEquals(attendees, count("select count(*) from attendee"));
        assertEquals(tickets, count("select count(*) from ticket"));
        assertEquals(readings, count("select count(*) from reading"));
        assertEquals(1, count("select count(*) from system_state where key = ?", DemoDataLoader.SEEDED_ON_KEY));
    }

    @Test
    void load_shiftsDatesSoEventOneRunsOnTheGivenDay() {
        // Given / Arrange - the seed is anchored to another day than TODAY

        // When / Act
        loader.load(TODAY, FixedClockConfig.NOW);

        // Then / Assert
        assertEquals(TODAY, DateRanges.localDate(instant("select start_at from event where id = 'e1'")));
    }

    @Test
    void load_neverPlacesNowRelativeTimestampsAfterTheLoadInstant() {
        // Given / Arrange - the seed was built hours after local midnight, the load happens at the fixed clock

        // When / Act
        loader.load(TODAY, FixedClockConfig.NOW);

        // Then / Assert
        for (String sql : new String[] {
            "select max(at) from reading",
            "select max(last_seen) from device",
            "select max(at) from check_in",
            "select max(at) from booth_visit",
            "select max(at) from audit_log"
        }) {
            Instant latest = instant(sql);
            assertTrue(!latest.isAfter(FixedClockConfig.NOW), sql + " is in the future: " + latest);
        }
        assertEquals(TODAY, DateRanges.localDate(instant("select start_at from event where id = 'e1'")));
    }

    @Test
    void reloadIfStale_reloadsWhenSeededOnIsNotToday() {
        // Given / Arrange
        loader.load(TODAY, FixedClockConfig.NOW);
        jdbc.update("delete from income");
        jdbc.update("update system_state set value = ? where key = ?", "2000-01-01", DemoDataLoader.SEEDED_ON_KEY);

        // When / Act
        loader.reloadIfStale();

        // Then / Assert - the marker (a past day) is stale, so the reload restores the rows for today
        assertEquals(seedDb.get("incomes").size(), count("select count(*) from income"));
        assertEquals(TODAY, loader.seededOn().orElseThrow());
    }

    @Test
    void reloadIfStale_keepsDataWhenSeededOnIsToday() {
        // Given / Arrange
        loader.reloadForToday();
        jdbc.update("delete from income");

        // When / Act
        loader.reloadIfStale();

        // Then / Assert
        assertEquals(0, count("select count(*) from income"));
    }
}
