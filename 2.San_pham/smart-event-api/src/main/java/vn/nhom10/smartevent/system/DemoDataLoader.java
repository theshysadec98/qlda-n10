package vn.nhom10.smartevent.system;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.common.time.DateRanges;
import vn.nhom10.smartevent.system.SeedTables.Column;
import vn.nhom10.smartevent.system.SeedTables.Table;

/**
 * Loads the shared demo seed (exported from the FE {@code buildSeed}) into the database, re-anchored to
 * "today". The whole reload (wipe + insert + {@code seeded_on} marker) is one transaction.
 */
@Service
public class DemoDataLoader {

    /** Key of the {@code system_state} row holding the local day the loaded seed is anchored to. */
    public static final String SEEDED_ON_KEY = "seeded_on";

    private static final Logger LOG = LoggerFactory.getLogger(DemoDataLoader.class);
    private static final String ANCHOR_FIELD = "anchorDate";
    private static final String BUILT_AT_FIELD = "builtAt";
    private static final String DB_FIELD = "db";

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final Resource seedResource;

    /**
     * Creates the loader.
     *
     * @param jdbc JDBC access used for truncate and batch inserts
     * @param objectMapper shared mapper used to read the seed file
     * @param clock business clock ({@code Asia/Ho_Chi_Minh}) deciding what "today" is
     * @param seedResource classpath location of the seed JSON
     */
    public DemoDataLoader(
            JdbcTemplate jdbc,
            ObjectMapper objectMapper,
            Clock clock,
            @Value("classpath:seed/seed.json") Resource seedResource) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
        this.clock = clock;
        this.seedResource = seedResource;
    }

    /**
     * Replaces all seeded data with the seed shifted to {@code today} and records {@code seeded_on}.
     *
     * @param today local day (business zone) the dates are re-anchored to
     * @param loadInstant instant of the load; now-relative timestamps are anchored to it
     */
    @Transactional
    public void load(LocalDate today, Instant loadInstant) {
        JsonNode seed = readSeed();
        LocalDate anchor = LocalDate.parse(seed.get(ANCHOR_FIELD).asText());
        Instant builtAt = Instant.parse(seed.get(BUILT_AT_FIELD).asText());
        JsonNode db = SeedShifter.shift(seed.get(DB_FIELD), anchor, today, builtAt, loadInstant);
        clear();
        int rows = 0;
        for (Table table : SeedTables.INSERT_ORDER) {
            rows += insert(table, db);
        }
        jdbc.update(
                "INSERT INTO system_state (\"key\", \"value\") VALUES (?, ?) "
                        + "ON CONFLICT (\"key\") DO UPDATE SET \"value\" = EXCLUDED.\"value\"",
                SEEDED_ON_KEY,
                today.toString());
        LOG.info("Demo seed loaded: {} rows anchored to {} (seed anchor {})", rows, today, anchor);
    }

    /** Reloads the seed for the current business day. */
    @Transactional
    public void reloadForToday() {
        load(today(), clock.instant());
    }

    /** Reloads the seed only when the loaded data is not anchored to the current business day. */
    @Transactional
    public void reloadIfStale() {
        LocalDate today = today();
        if (seededOn().filter(today::equals).isEmpty()) {
            load(today, clock.instant());
        }
    }

    /**
     * Returns the day the currently loaded seed is anchored to.
     *
     * @return the {@code seeded_on} marker, empty if nothing was ever loaded
     */
    public Optional<LocalDate> seededOn() {
        return jdbc
                .queryForList("SELECT \"value\" FROM system_state WHERE \"key\" = ?", String.class, SEEDED_ON_KEY)
                .stream()
                .findFirst()
                .map(LocalDate::parse);
    }

    /**
     * Truncates every seeded table (reverse FK order, CASCADE) and removes the {@code seeded_on} marker. Public so
     * integration tests of every module can reset the shared database.
     */
    @Transactional
    public void clear() {
        List<Table> reversed = new ArrayList<>(SeedTables.INSERT_ORDER);
        Collections.reverse(reversed);
        jdbc.execute("TRUNCATE TABLE "
                + reversed.stream().map(t -> "\"" + t.name() + "\"").collect(Collectors.joining(", "))
                + " CASCADE");
        jdbc.update("DELETE FROM system_state WHERE \"key\" = ?", SEEDED_ON_KEY);
    }

    private LocalDate today() {
        return LocalDate.now(clock.withZone(DateRanges.ZONE));
    }

    private JsonNode readSeed() {
        try (InputStream in = seedResource.getInputStream()) {
            return objectMapper.readTree(in);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot read demo seed " + seedResource, e);
        }
    }

    private int insert(Table table, JsonNode db) {
        List<Object[]> rows = new ArrayList<>();
        for (JsonNode doc : db.path(table.collection())) {
            if (table.arrayField() == null) {
                rows.add(row(table, doc, doc, 0));
            } else {
                JsonNode elements = doc.path(table.arrayField());
                for (int position = 0; position < elements.size(); position++) {
                    rows.add(row(table, doc, elements.get(position), position));
                }
            }
        }
        if (rows.isEmpty()) {
            return 0;
        }
        List<Column> columns = table.columns();
        String sql = "INSERT INTO \"" + table.name() + "\" ("
                + columns.stream().map(c -> "\"" + c.sql() + "\"").collect(Collectors.joining(", "))
                + ") VALUES ("
                + columns.stream().map(Column::placeholder).collect(Collectors.joining(", ")) + ")";
        jdbc.batchUpdate(
                sql, rows, columns.stream().mapToInt(c -> c.type().sqlType).toArray());
        return rows.size();
    }

    private static Object[] row(Table table, JsonNode parent, JsonNode element, int position) {
        Object[] values = new Object[table.columns().size()];
        for (int i = 0; i < values.length; i++) {
            Column column = table.columns().get(i);
            values[i] = switch (column.source()) {
                case FIELD -> convert(column, element.get(column.json()));
                case PARENT -> convert(column, parent.get(column.json()));
                case POSITION -> position;
                case ELEMENT -> convert(column, element);
            };
        }
        return values;
    }

    private static Object convert(Column column, JsonNode value) {
        if (value == null || value.isNull()) {
            return null;
        }
        return switch (column.type()) {
            case STRING -> value.asText();
            case INT -> value.intValue();
            case LONG -> value.longValue();
            case DOUBLE -> value.doubleValue();
            case BOOL -> value.booleanValue();
            case TIMESTAMP -> OffsetDateTime.ofInstant(Instant.parse(value.asText()), ZoneOffset.UTC);
        };
    }
}
