package vn.nhom10.smartevent;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AppUser;
import vn.nhom10.smartevent.admin.AppUserRepository;
import vn.nhom10.smartevent.admin.AuditLog;
import vn.nhom10.smartevent.admin.AuditLogRepository;
import vn.nhom10.smartevent.attendee.Attendee;
import vn.nhom10.smartevent.attendee.AttendeeRepository;
import vn.nhom10.smartevent.attendee.Segment;
import vn.nhom10.smartevent.checkin.CheckIn;
import vn.nhom10.smartevent.checkin.CheckInMethod;
import vn.nhom10.smartevent.checkin.CheckInRepository;
import vn.nhom10.smartevent.common.persistence.OwnedValueRow;
import vn.nhom10.smartevent.common.security.Role;
import vn.nhom10.smartevent.event.Event;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.event.EventStatus;
import vn.nhom10.smartevent.event.PlanTask;
import vn.nhom10.smartevent.event.PlanTaskRepository;
import vn.nhom10.smartevent.event.Priority;
import vn.nhom10.smartevent.event.TaskStatus;
import vn.nhom10.smartevent.program.Room;
import vn.nhom10.smartevent.program.RoomRepository;
import vn.nhom10.smartevent.program.Session;
import vn.nhom10.smartevent.program.SessionRepository;
import vn.nhom10.smartevent.program.Speaker;
import vn.nhom10.smartevent.program.SpeakerRepository;
import vn.nhom10.smartevent.staff.Staff;
import vn.nhom10.smartevent.staff.StaffPosition;
import vn.nhom10.smartevent.staff.StaffRepository;
import vn.nhom10.smartevent.support.PostgresIntegrationTest;
import vn.nhom10.smartevent.ticketing.DiscountCode;
import vn.nhom10.smartevent.ticketing.DiscountCodeRepository;
import vn.nhom10.smartevent.ticketing.OrderItem;
import vn.nhom10.smartevent.ticketing.OrderStatus;
import vn.nhom10.smartevent.ticketing.PurchaseOrder;
import vn.nhom10.smartevent.ticketing.PurchaseOrderRepository;
import vn.nhom10.smartevent.ticketing.Ticket;
import vn.nhom10.smartevent.ticketing.TicketRepository;
import vn.nhom10.smartevent.ticketing.TicketStatus;
import vn.nhom10.smartevent.ticketing.TicketType;
import vn.nhom10.smartevent.ticketing.TicketTypeRepository;

/** Verifies the V1 migration, entity mappings, constraints and repository finders against PostgreSQL. */
@Transactional
class CoreSchemaIT extends PostgresIntegrationTest {

    private static final Instant T0 = Instant.parse("2026-12-01T01:00:00Z");

    @Autowired
    private EntityManager em;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EventRepository events;

    @Autowired
    private PlanTaskRepository tasks;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private SpeakerRepository speakers;

    @Autowired
    private SessionRepository sessions;

    @Autowired
    private AttendeeRepository attendees;

    @Autowired
    private TicketTypeRepository ticketTypes;

    @Autowired
    private DiscountCodeRepository discountCodes;

    @Autowired
    private PurchaseOrderRepository orders;

    @Autowired
    private TicketRepository tickets;

    @Autowired
    private CheckInRepository checkIns;

    @Autowired
    private StaffRepository staffMembers;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private AuditLogRepository audits;

    @Test
    void flyway_migrationV1_isApplied() {
        // Given / Arrange
        final String sql = "select count(*) from flyway_schema_history where version = '1' and success";

        // When / Act
        final Integer applied = jdbc.queryForObject(sql, Integer.class);

        // Then / Assert
        assertEquals(1, applied);
    }

    @Test
    void saveAndReload_fullGraph_roundTripsEveryField() {
        // Given / Arrange
        final String p = uid();
        final Graph g = seed(p);

        // When / Act
        em.flush();
        em.clear();
        final Event event = events.findById(g.eventId).orElseThrow();
        final Attendee attendee = attendees.findById(g.attendeeId).orElseThrow();
        final Session session = sessions.findById(p + "-s").orElseThrow();
        final PurchaseOrder order = orders.findById(p + "-o").orElseThrow();
        final Ticket ticket = tickets.findByCode(p + "-code").orElseThrow();

        // Then / Assert
        assertEquals(EventStatus.PUBLISHED, event.getStatus());
        assertEquals(T0, event.getStartAt());
        assertNull(event.getCoverUrl());
        assertEquals(List.of("ai", "iot"), attendee.getInterests());
        assertEquals(List.of(p + "-s"), attendee.getScheduleSessionIds());
        assertEquals(Segment.VIP, attendee.getSegment());
        assertEquals(List.of(p + "-sp2", p + "-sp1"), session.getSpeakerIds());
        assertEquals(1, order.getItems().size());
        assertEquals(2, order.getItems().get(0).getQty());
        assertEquals(150_000L, order.getItems().get(0).getUnitPrice());
        assertEquals(OrderStatus.PAID, order.getStatus());
        assertEquals(TicketStatus.VALID, ticket.getStatus());
        assertEquals(p + "-nfc", ticket.getNfcUid());
    }

    @Test
    void saveTicket_duplicateCode_throwsDataIntegrityViolation() {
        // Given / Arrange
        final String p = uid();
        final Graph g = seed(p);
        final Ticket duplicate = new Ticket(
                p + "-t2", p + "-code", g.eventId, p + "-tt", g.attendeeId, p + "-o", TicketStatus.VALID, null);

        // When / Act
        final DataIntegrityViolationException ex =
                assertThrows(DataIntegrityViolationException.class, () -> tickets.saveAndFlush(duplicate));

        // Then / Assert
        assertTrue(ex.getMessage().contains("uq_ticket_code"));
    }

    @Test
    void saveCheckIn_duplicateTicketId_throwsDataIntegrityViolation() {
        // Given / Arrange
        final String p = uid();
        final Graph g = seed(p);
        checkIns.saveAndFlush(
                new CheckIn(p + "-c1", p + "-t", g.eventId, CheckInMethod.QR, "A", p + "-st", p + "-u", T0));
        final CheckIn second =
                new CheckIn(p + "-c2", p + "-t", g.eventId, CheckInMethod.NFC, "B", p + "-st", p + "-u", T0);

        // When / Act
        final DataIntegrityViolationException ex =
                assertThrows(DataIntegrityViolationException.class, () -> checkIns.saveAndFlush(second));

        // Then / Assert
        assertTrue(ex.getMessage().contains("uq_check_in_ticket"));
    }

    @Test
    void saveDiscountCode_duplicateCodeInSameEvent_throwsDataIntegrityViolation() {
        // Given / Arrange
        final String p = uid();
        final Graph g = seed(p);
        final DiscountCode duplicate = new DiscountCode(p + "-d2", g.eventId, "SALE10", 10, 5, 0);

        // When / Act
        final DataIntegrityViolationException ex =
                assertThrows(DataIntegrityViolationException.class, () -> discountCodes.saveAndFlush(duplicate));

        // Then / Assert
        assertTrue(ex.getMessage().contains("uq_discount_code_event_code"));
    }

    @Test
    void saveUnknownEnumCodeInDatabase_isRejectedByCheckConstraint() {
        // Given / Arrange
        final String p = uid();
        seed(p);
        final String sql = "update ticket set status = 'expired' where id = ?";

        // When / Act
        final DataIntegrityViolationException ex =
                assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(sql, p + "-t"));

        // Then / Assert
        assertTrue(ex.getMessage().contains("status"));
    }

    @Test
    void findRows_filtersAreAppliedInSqlAndNullMeansAll() {
        // Given / Arrange
        final String p = uid();
        final Graph g = seed(p);
        tasks.save(new PlanTask(p + "-k1", g.eventId, "A", null, TaskStatus.TODO, T0, T0, Priority.LOW));
        tasks.save(new PlanTask(p + "-k2", g.eventId, "B", p + "-st", TaskStatus.DONE, T0, T0, Priority.HIGH));
        em.flush();

        // When / Act
        final var allTasks = tasks.findRows(g.eventId, null, null);
        final var doneTasks = tasks.findRows(g.eventId, null, TaskStatus.DONE);
        final var assigned = tasks.findRows(g.eventId, p + "-st", null);
        final var published = events.findByStatusOrderByStartAtAscIdAsc(EventStatus.PUBLISHED);
        final var draft = events.findByStatusOrderByStartAtAscIdAsc(EventStatus.DRAFT);
        final var validTickets = tickets.findRows(g.eventId, g.attendeeId, TicketStatus.VALID);
        final var usedTickets = tickets.findRows(g.eventId, null, TicketStatus.USED);
        final var vipAttendees = attendees.findRows(g.eventId, Segment.VIP);
        final var pressAttendees = attendees.findRows(g.eventId, Segment.PRESS);
        final var roomSessions = sessions.findRows(g.eventId, p + "-r");
        final var otherRoomSessions = sessions.findRows(g.eventId, "none");
        final var adminUsers = users.findRows(Role.ADMIN);
        final var ordersOfAttendee = orders.findRows(null, g.attendeeId);

        // Then / Assert
        assertEquals(2, allTasks.size());
        assertEquals(List.of(p + "-k2"), doneTasks.stream().map(r -> r.getId()).toList());
        assertEquals(List.of(p + "-k2"), assigned.stream().map(r -> r.getId()).toList());
        assertTrue(published.stream().anyMatch(r -> r.getId().equals(g.eventId)));
        assertFalse(draft.stream().anyMatch(r -> r.getId().equals(g.eventId)));
        assertEquals(1, validTickets.size());
        assertTrue(usedTickets.isEmpty());
        assertEquals(1, vipAttendees.size());
        assertTrue(pressAttendees.isEmpty());
        assertEquals(1, roomSessions.size());
        assertTrue(otherRoomSessions.isEmpty());
        assertTrue(adminUsers.stream().anyMatch(r -> r.getId().equals(p + "-u")));
        assertEquals(1, ordersOfAttendee.size());
    }

    @Test
    void batchFinders_loadCollectionsInOrderWithoutQueryPerOwner() {
        // Given / Arrange
        final String p = uid();
        final Graph g = seed(p);
        em.flush();
        em.clear();

        // When / Act
        final List<OwnedValueRow> speakerRows = sessions.findSpeakerIds(List.of(p + "-s"));
        final List<OwnedValueRow> interestRows = attendees.findInterests(List.of(g.attendeeId));
        final List<OwnedValueRow> scheduleRows = attendees.findScheduleSessionIds(List.of(g.attendeeId));
        final var itemRows = orders.findItems(List.of(p + "-o"));

        // Then / Assert
        assertEquals(
                List.of(p + "-sp2", p + "-sp1"),
                speakerRows.stream().map(OwnedValueRow::getValue).toList());
        assertEquals(
                List.of("ai", "iot"),
                interestRows.stream().map(OwnedValueRow::getValue).toList());
        assertEquals(
                List.of(p + "-s"),
                scheduleRows.stream().map(OwnedValueRow::getValue).toList());
        assertEquals(1, itemRows.size());
        assertEquals(p + "-tt", itemRows.get(0).getTicketTypeId());
    }

    @Test
    void lockFinders_returnEntitiesInsideTransaction() {
        // Given / Arrange
        final String p = uid();
        final Graph g = seed(p);

        // When / Act
        final Optional<TicketType> one = ticketTypes.findForUpdateById(p + "-tt");
        final List<TicketType> many = ticketTypes.findAllForUpdateByIdIn(List.of(p + "-tt"));
        final List<DiscountCode> codes = discountCodes.findAllForUpdateByEventIdAndLowerCode(g.eventId, "sale10");
        final Optional<Ticket> byCode = tickets.findForUpdateByCodeIgnoreCase(p.toUpperCase(Locale.ROOT) + "-CODE");
        final Optional<Ticket> byNfc = tickets.findForUpdateByNfcUid(p + "-nfc");

        // Then / Assert
        assertTrue(one.isPresent());
        assertEquals(1, many.size());
        assertEquals(1, codes.size());
        assertTrue(byCode.isPresent());
        assertEquals(byCode.get(), byNfc.orElseThrow());
    }

    @Test
    void auditLog_findRows_newestFirstWithLimit() {
        // Given / Arrange
        final String p = uid();
        seed(p);
        audits.save(new AuditLog(p + "-a1", p + "-u", "login", "x", T0));
        audits.save(new AuditLog(p + "-a2", p + "-u", "logout", "y", T0.plusSeconds(60)));
        em.flush();

        // When / Act
        final var rows = audits.findRows(p + "-u", PageRequest.of(0, 1));

        // Then / Assert
        assertEquals(1, rows.size());
        assertEquals(p + "-a2", rows.get(0).getId());
    }

    @Test
    void batchFinders_emptyIdCollection_returnEmptyWithoutSqlError() {
        // Given / Arrange
        final List<String> none = List.of();

        // When / Act
        final var speakerRows = sessions.findSpeakerIds(none);
        final var interestRows = attendees.findInterests(none);
        final var scheduleRows = attendees.findScheduleSessionIds(none);
        final var itemRows = orders.findItems(none);
        final var lockedTypes = ticketTypes.findAllForUpdateByIdIn(none);

        // Then / Assert
        assertTrue(speakerRows.isEmpty());
        assertTrue(interestRows.isEmpty());
        assertTrue(scheduleRows.isEmpty());
        assertTrue(itemRows.isEmpty());
        assertTrue(lockedTypes.isEmpty());
    }

    @Test
    void saveTicket_duplicateNfcUid_throwsDataIntegrityViolationButNullsRepeat() {
        // Given / Arrange
        final String p = uid();
        final Graph g = seed(p);
        tickets.saveAndFlush(new Ticket(
                p + "-n1", p + "-c1", g.eventId, p + "-tt", g.attendeeId, p + "-o", TicketStatus.VALID, null));
        tickets.saveAndFlush(new Ticket(
                p + "-n2", p + "-c2", g.eventId, p + "-tt", g.attendeeId, p + "-o", TicketStatus.VALID, null));
        final Ticket sameNfc = new Ticket(
                p + "-n3", p + "-c3", g.eventId, p + "-tt", g.attendeeId, p + "-o", TicketStatus.VALID, p + "-nfc");

        // When / Act
        final DataIntegrityViolationException ex =
                assertThrows(DataIntegrityViolationException.class, () -> tickets.saveAndFlush(sameNfc));

        // Then / Assert
        assertTrue(ex.getMessage().contains("uq_ticket_nfc_uid"));
    }

    @ParameterizedTest
    @MethodSource("allEnumValues")
    void everyEnumValue_isPersistedAndReloadedFromItsColumn(Enum<?> value) {
        // Given / Arrange
        final String p = uid();
        final Graph g = seed(p);

        // When / Act
        final Enum<?> reloaded = saveWithEnumAndReload(p, g, value);

        // Then / Assert
        assertSame(value, reloaded);
    }

    static Stream<Enum<?>> allEnumValues() {
        return Stream.of(
                        EventStatus.values(),
                        TaskStatus.values(),
                        Priority.values(),
                        Segment.values(),
                        OrderStatus.values(),
                        TicketStatus.values(),
                        CheckInMethod.values(),
                        Role.values())
                .flatMap(Arrays::stream);
    }

    private Enum<?> saveWithEnumAndReload(String p, Graph g, Enum<?> value) {
        final String id = p + "-x";
        switch (value) {
            case EventStatus v -> events.save(new Event(id, "n", id, "v", T0, T0, v, 1, null));
            case TaskStatus v -> tasks.save(new PlanTask(id, g.eventId, "t", null, v, T0, T0, Priority.LOW));
            case Priority v -> tasks.save(new PlanTask(id, g.eventId, "t", null, TaskStatus.TODO, T0, T0, v));
            case Segment v ->
                attendees.save(new Attendee(id, g.eventId, "n", "e", "p", null, v, T0, List.of(), List.of()));
            case OrderStatus v ->
                orders.save(new PurchaseOrder(id, g.eventId, g.attendeeId, null, 0L, v, T0, List.of()));
            case TicketStatus v ->
                tickets.save(new Ticket(id, id, g.eventId, p + "-tt", g.attendeeId, p + "-o", v, null));
            case CheckInMethod v ->
                checkIns.save(new CheckIn(id, p + "-t", g.eventId, v, "g", p + "-st", p + "-u", T0));
            case Role v -> users.save(new AppUser(id, "n", "e", v, null, null, null, null, null));
            default -> throw new IllegalArgumentException("Unmapped enum " + value);
        }
        em.flush();
        em.clear();
        return switch (value) {
            case EventStatus v -> events.findById(id).orElseThrow().getStatus();
            case TaskStatus v -> tasks.findById(id).orElseThrow().getStatus();
            case Priority v -> tasks.findById(id).orElseThrow().getPriority();
            case Segment v -> attendees.findById(id).orElseThrow().getSegment();
            case OrderStatus v -> orders.findById(id).orElseThrow().getStatus();
            case TicketStatus v -> tickets.findById(id).orElseThrow().getStatus();
            case CheckInMethod v -> checkIns.findById(id).orElseThrow().getMethod();
            case Role v -> users.findById(id).orElseThrow().getRole();
            default -> throw new IllegalArgumentException("Unmapped enum " + value);
        };
    }

    private static String uid() {
        return UUID.randomUUID().toString().substring(0, 8);
    }

    private Graph seed(String p) {
        final String eventId = p + "-e";
        final String attendeeId = p + "-a";
        events.save(new Event(
                eventId,
                "Event " + p,
                p + "-slug",
                "Hall",
                T0,
                T0.plusSeconds(3600),
                EventStatus.PUBLISHED,
                100,
                null));
        rooms.save(new Room(p + "-r", eventId, "Room", 50));
        speakers.save(new Speaker(p + "-sp1", "S1", "CTO", "ACME"));
        speakers.save(new Speaker(p + "-sp2", "S2", "CEO", "ACME"));
        sessions.save(new Session(
                p + "-s", eventId, p + "-r", "Talk", "ai", T0, T0.plusSeconds(1800), List.of(p + "-sp2", p + "-sp1")));
        attendees.save(new Attendee(
                attendeeId,
                eventId,
                "Nguyen A",
                p + "@mail.test",
                "0900",
                null,
                Segment.VIP,
                T0,
                List.of("ai", "iot"),
                List.of(p + "-s")));
        ticketTypes.save(new TicketType(p + "-tt", eventId, "Standard", 150_000L, 10, 2, T0.minusSeconds(86400), T0));
        discountCodes.save(new DiscountCode(p + "-d1", eventId, "SALE10", 10, 5, 0));
        orders.save(new PurchaseOrder(
                p + "-o",
                eventId,
                attendeeId,
                null,
                300_000L,
                OrderStatus.PAID,
                T0,
                List.of(new OrderItem(p + "-tt", 2, 150_000L))));
        tickets.save(new Ticket(
                p + "-t", p + "-code", eventId, p + "-tt", attendeeId, p + "-o", TicketStatus.VALID, p + "-nfc"));
        staffMembers.save(new Staff(p + "-st", eventId, "Staff", "0901", StaffPosition.CHECKIN, false));
        users.save(new AppUser(p + "-u", "Admin " + p, p + "@admin.test", Role.ADMIN, null, null, null, null, null));
        em.flush();
        return new Graph(eventId, attendeeId);
    }

    private record Graph(String eventId, String attendeeId) {}
}
