package vn.nhom10.smartevent.system;

import java.sql.Types;
import java.util.List;
import java.util.Locale;

/**
 * Declarative mapping of the shared seed JSON onto database tables, listed in foreign-key (insert) order.
 *
 * <p>A root table reads one row per element of a top-level {@code db} collection; a child table reads one
 * row per element of an array field inside each parent document (order items, session speakers, ...).
 * SQL column names are derived from the camelCase JSON names ({@code eventId -> event_id}).
 */
final class SeedTables {

    /** Value conversion applied when binding a JSON value. */
    enum Type {
        STRING(Types.VARCHAR),
        INT(Types.INTEGER),
        LONG(Types.BIGINT),
        DOUBLE(Types.DOUBLE),
        BOOL(Types.BOOLEAN),
        TIMESTAMP(Types.TIMESTAMP_WITH_TIMEZONE);

        final int sqlType;

        Type(int sqlType) {
            this.sqlType = sqlType;
        }
    }

    /** Where a column value comes from. */
    enum Source {
        /** A field of the row object. */
        FIELD,
        /** A field of the parent document (child tables). */
        PARENT,
        /** Index of the element inside its parent array (child tables). */
        POSITION,
        /** The scalar array element itself (child tables of string arrays). */
        ELEMENT
    }

    /**
     * One column.
     *
     * @param sql column name
     * @param json JSON field the bound value is read from
     * @param type value conversion
     * @param source where the value comes from
     * @param placeholder SQL value expression containing exactly one {@code ?} for the bound value
     */
    record Column(String sql, String json, Type type, Source source, String placeholder) {

        Column(String sql, String json, Type type, Source source) {
            this(sql, json, type, source, BIND);
        }
    }

    /** Plain bind placeholder. */
    static final String BIND = "?";

    /** Fallback recorder of a seeded check-in whose staff member has no app user (the demo organizer). */
    static final String SEED_CHECK_IN_FALLBACK_USER = "u-organizer";

    /**
     * {@code check_in.checked_in_by} of seeded rows (the seed has only {@code staffId}): the app user linked to that
     * staff member, otherwise {@link #SEED_CHECK_IN_FALLBACK_USER}. {@code app_user} is inserted earlier.
     */
    private static final String CHECKED_IN_BY_FROM_STAFF =
            "COALESCE((SELECT u.id FROM app_user u WHERE u.staff_id = ? ORDER BY u.id LIMIT 1), '"
                    + SEED_CHECK_IN_FALLBACK_USER + "')";

    /**
     * One target table.
     *
     * @param name table name
     * @param collection top-level {@code db} collection the rows come from
     * @param arrayField array field inside each document for child tables, otherwise {@code null}
     * @param columns columns in insert order
     */
    record Table(String name, String collection, String arrayField, List<Column> columns) {}

    /** Tables in insert order (parents before children); delete runs in the reverse order. */
    static final List<Table> INSERT_ORDER = List.of(
            root("speaker", "speakers", s("id"), s("name"), s("title"), s("company")),
            root("vendor", "vendors", s("id"), s("name"), s("category"), s("contactName"), s("phone"), d("rating")),
            root("sponsor", "sponsors", s("id"), s("name"), s("logoUrl"), s("contactName")),
            root(
                    "event",
                    "events",
                    s("id"),
                    s("name"),
                    s("slug"),
                    s("venue"),
                    t("startAt"),
                    t("endAt"),
                    s("status"),
                    i("capacity"),
                    s("coverUrl")),
            root("room", "rooms", s("id"), s("eventId"), s("name"), i("capacity")),
            root(
                    "session",
                    "sessions",
                    s("id"),
                    s("eventId"),
                    s("roomId"),
                    s("title"),
                    s("track"),
                    t("startAt"),
                    t("endAt")),
            child(
                    "session_speaker",
                    "sessions",
                    "speakerIds",
                    parent("session_id", "id"),
                    position(),
                    element("speaker_id")),
            root("milestone", "milestones", s("id"), s("eventId"), s("title"), t("dueAt"), b("done")),
            root("staff", "staff", s("id"), s("eventId"), s("fullName"), s("phone"), s("position"), b("isVolunteer")),
            root(
                    "plan_task",
                    "planTasks",
                    s("id"),
                    s("eventId"),
                    s("title"),
                    s("assigneeStaffId"),
                    s("status"),
                    t("startAt"),
                    t("dueAt"),
                    s("priority")),
            root(
                    "attendee",
                    "attendees",
                    s("id"),
                    s("eventId"),
                    s("fullName"),
                    s("email"),
                    s("phone"),
                    s("company"),
                    s("segment"),
                    t("createdAt")),
            child(
                    "attendee_interest",
                    "attendees",
                    "interests",
                    parent("attendee_id", "id"),
                    position(),
                    element("interest")),
            child(
                    "attendee_schedule",
                    "attendees",
                    "scheduleSessionIds",
                    parent("attendee_id", "id"),
                    position(),
                    element("session_id")),
            root(
                    "app_user",
                    "users",
                    s("id"),
                    s("name"),
                    s("email"),
                    s("role"),
                    s("avatarUrl"),
                    s("vendorId"),
                    s("sponsorId"),
                    s("staffId"),
                    s("attendeeId")),
            root("audit_log", "auditLogs", s("id"), s("userId"), s("action"), s("target"), t("at")),
            root("zone", "zones", s("id"), s("eventId"), s("name"), i("capacity"), d("x"), d("y"), d("w"), d("h")),
            root("shift", "shifts", s("id"), s("staffId"), s("zoneId"), t("startAt"), t("endAt"), t("attendedAt")),
            root("device", "devices", s("id"), s("eventId"), s("zoneId"), s("kind"), s("status"), t("lastSeen")),
            root("reading", "readings", s("deviceId"), t("at"), s("zoneId"), i("people"), d("temperature")),
            root(
                    "ticket_type",
                    "ticketTypes",
                    s("id"),
                    s("eventId"),
                    s("name"),
                    l("price"),
                    i("quota"),
                    i("sold"),
                    t("salesStart"),
                    t("salesEnd")),
            root(
                    "discount_code",
                    "discountCodes",
                    s("id"),
                    s("eventId"),
                    s("code"),
                    d("percent"),
                    i("usageLimit"),
                    i("used")),
            root(
                    "purchase_order",
                    "orders",
                    s("id"),
                    s("eventId"),
                    s("attendeeId"),
                    s("discountCode"),
                    l("total"),
                    s("status"),
                    t("createdAt")),
            child(
                    "order_item",
                    "orders",
                    "items",
                    parent("order_id", "id"),
                    position(),
                    s("ticketTypeId"),
                    i("qty"),
                    l("unitPrice")),
            root(
                    "ticket",
                    "tickets",
                    s("id"),
                    s("code"),
                    s("eventId"),
                    s("ticketTypeId"),
                    s("attendeeId"),
                    s("orderId"),
                    s("status"),
                    s("nfcUid")),
            root(
                    "check_in",
                    "checkIns",
                    s("id"),
                    s("ticketId"),
                    s("eventId"),
                    s("method"),
                    s("gate"),
                    s("staffId"),
                    new Column("checked_in_by", "staffId", Type.STRING, Source.FIELD, CHECKED_IN_BY_FROM_STAFF),
                    t("at")),
            root(
                    "vendor_contract",
                    "vendorContracts",
                    s("id"),
                    s("eventId"),
                    s("vendorId"),
                    s("title"),
                    l("value"),
                    l("paid"),
                    s("status")),
            root(
                    "vendor_delivery",
                    "vendorDeliveries",
                    s("id"),
                    s("contractId"),
                    s("item"),
                    t("scheduledAt"),
                    s("status")),
            root(
                    "sponsorship",
                    "sponsorships",
                    s("id"),
                    s("eventId"),
                    s("sponsorId"),
                    s("tier"),
                    l("amount"),
                    s("stage")),
            root("sponsor_benefit", "sponsorBenefits", s("id"), s("sponsorshipId"), s("title"), b("done")),
            root("booth_visit", "boothVisits", s("id"), s("sponsorId"), s("attendeeId"), t("at")),
            root(
                    "budget_item",
                    "budgetItems",
                    s("id"),
                    s("eventId"),
                    s("category"),
                    s("name"),
                    l("planned"),
                    l("actual")),
            root("income", "incomes", s("id"), s("eventId"), s("source"), l("amount"), s("note")),
            root(
                    "feedback",
                    "feedback",
                    s("id"),
                    s("eventId"),
                    s("attendeeId"),
                    i("nps"),
                    i("rating"),
                    s("comment"),
                    t("createdAt")),
            child(
                    "feedback_session_rating",
                    "feedback",
                    "sessionRatings",
                    parent("feedback_id", "id"),
                    position(),
                    s("sessionId"),
                    i("rating")));

    private SeedTables() {}

    private static Table root(String name, String collection, Column... columns) {
        return new Table(name, collection, null, List.of(columns));
    }

    private static Table child(String name, String collection, String arrayField, Column... columns) {
        return new Table(name, collection, arrayField, List.of(columns));
    }

    private static Column field(String json, Type type) {
        return new Column(snake(json), json, type, Source.FIELD);
    }

    private static Column s(String json) {
        return field(json, Type.STRING);
    }

    private static Column i(String json) {
        return field(json, Type.INT);
    }

    private static Column l(String json) {
        return field(json, Type.LONG);
    }

    private static Column d(String json) {
        return field(json, Type.DOUBLE);
    }

    private static Column b(String json) {
        return field(json, Type.BOOL);
    }

    private static Column t(String json) {
        return field(json, Type.TIMESTAMP);
    }

    private static Column parent(String sql, String json) {
        return new Column(sql, json, Type.STRING, Source.PARENT);
    }

    private static Column position() {
        return new Column("position", "", Type.INT, Source.POSITION);
    }

    private static Column element(String sql) {
        return new Column(sql, "", Type.STRING, Source.ELEMENT);
    }

    private static String snake(String camel) {
        return camel.replaceAll("([a-z0-9])([A-Z])", "$1_$2").toLowerCase(Locale.ROOT);
    }
}
