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
import java.util.UUID;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AppUser;
import vn.nhom10.smartevent.admin.AppUserRepository;
import vn.nhom10.smartevent.attendee.Attendee;
import vn.nhom10.smartevent.attendee.AttendeeRepository;
import vn.nhom10.smartevent.attendee.Segment;
import vn.nhom10.smartevent.budget.BudgetCategory;
import vn.nhom10.smartevent.budget.BudgetItem;
import vn.nhom10.smartevent.budget.BudgetItemRepository;
import vn.nhom10.smartevent.budget.Income;
import vn.nhom10.smartevent.budget.IncomeRepository;
import vn.nhom10.smartevent.budget.IncomeSource;
import vn.nhom10.smartevent.common.security.Role;
import vn.nhom10.smartevent.event.Event;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.event.EventStatus;
import vn.nhom10.smartevent.feedback.Feedback;
import vn.nhom10.smartevent.feedback.FeedbackRepository;
import vn.nhom10.smartevent.feedback.SessionRating;
import vn.nhom10.smartevent.iot.Device;
import vn.nhom10.smartevent.iot.DeviceKind;
import vn.nhom10.smartevent.iot.DeviceRepository;
import vn.nhom10.smartevent.iot.DeviceStatus;
import vn.nhom10.smartevent.iot.Reading;
import vn.nhom10.smartevent.iot.ReadingBatchWriter;
import vn.nhom10.smartevent.iot.ReadingRepository;
import vn.nhom10.smartevent.iot.Zone;
import vn.nhom10.smartevent.iot.ZoneRepository;
import vn.nhom10.smartevent.program.Room;
import vn.nhom10.smartevent.program.RoomRepository;
import vn.nhom10.smartevent.program.Session;
import vn.nhom10.smartevent.program.SessionRepository;
import vn.nhom10.smartevent.sponsor.BoothVisit;
import vn.nhom10.smartevent.sponsor.BoothVisitRepository;
import vn.nhom10.smartevent.sponsor.Sponsor;
import vn.nhom10.smartevent.sponsor.SponsorBenefit;
import vn.nhom10.smartevent.sponsor.SponsorBenefitRepository;
import vn.nhom10.smartevent.sponsor.SponsorRepository;
import vn.nhom10.smartevent.sponsor.SponsorStage;
import vn.nhom10.smartevent.sponsor.SponsorTier;
import vn.nhom10.smartevent.sponsor.Sponsorship;
import vn.nhom10.smartevent.sponsor.SponsorshipRepository;
import vn.nhom10.smartevent.staff.Shift;
import vn.nhom10.smartevent.staff.ShiftRepository;
import vn.nhom10.smartevent.staff.Staff;
import vn.nhom10.smartevent.staff.StaffPosition;
import vn.nhom10.smartevent.staff.StaffRepository;
import vn.nhom10.smartevent.support.PostgresIntegrationTest;
import vn.nhom10.smartevent.vendor.ContractStatus;
import vn.nhom10.smartevent.vendor.DeliveryStatus;
import vn.nhom10.smartevent.vendor.Vendor;
import vn.nhom10.smartevent.vendor.VendorCategory;
import vn.nhom10.smartevent.vendor.VendorContract;
import vn.nhom10.smartevent.vendor.VendorContractRepository;
import vn.nhom10.smartevent.vendor.VendorDelivery;
import vn.nhom10.smartevent.vendor.VendorDeliveryRepository;
import vn.nhom10.smartevent.vendor.VendorRepository;

/** Verifies the V2 migration, operations/partners mappings, constraints and finders against PostgreSQL. */
@Transactional
class OperationsSchemaIT extends PostgresIntegrationTest {

    private static final Instant T0 = Instant.parse("2026-12-01T01:00:00Z");
    private static final int WINDOW = 60;

    @Autowired
    private EntityManager em;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EventRepository events;

    @Autowired
    private RoomRepository rooms;

    @Autowired
    private SessionRepository sessions;

    @Autowired
    private AttendeeRepository attendees;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private StaffRepository staffRepo;

    @Autowired
    private ShiftRepository shifts;

    @Autowired
    private ZoneRepository zones;

    @Autowired
    private DeviceRepository devices;

    @Autowired
    private ReadingRepository readings;

    @Autowired
    private ReadingBatchWriter readingWriter;

    @Autowired
    private VendorRepository vendors;

    @Autowired
    private VendorContractRepository contracts;

    @Autowired
    private VendorDeliveryRepository deliveries;

    @Autowired
    private SponsorRepository sponsors;

    @Autowired
    private SponsorshipRepository sponsorships;

    @Autowired
    private SponsorBenefitRepository benefits;

    @Autowired
    private BoothVisitRepository boothVisits;

    @Autowired
    private BudgetItemRepository budgetItems;

    @Autowired
    private IncomeRepository incomes;

    @Autowired
    private FeedbackRepository feedbacks;

    @Test
    void flyway_migrationV2_isApplied() {
        // Given / Arrange
        final String sql = "select count(*) from flyway_schema_history where version = '2' and success";

        // When / Act
        final Integer applied = jdbc.queryForObject(sql, Integer.class);

        // Then / Assert
        assertEquals(1, applied);
    }

    @Test
    void saveAndReload_operationsGraph_roundTripsEveryField() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);

        // When / Act
        em.flush();
        em.clear();
        final Staff staff = staffRepo.findById(c.staffId).orElseThrow();
        final Shift shift = shifts.findById(p + "-sh").orElseThrow();
        final Zone zone = zones.findById(c.zoneId).orElseThrow();
        final Device device = devices.findById(c.deviceId).orElseThrow();
        final Vendor vendor = vendors.findById(c.vendorId).orElseThrow();
        final VendorContract contract = contracts.findById(c.contractId).orElseThrow();
        final VendorDelivery delivery = deliveries.findById(p + "-dl").orElseThrow();
        final Sponsor sponsor = sponsors.findById(c.sponsorId).orElseThrow();
        final Sponsorship sponsorship = sponsorships.findById(c.sponsorshipId).orElseThrow();
        final SponsorBenefit benefit = benefits.findById(p + "-sb").orElseThrow();
        final BoothVisit visit = boothVisits.findById(p + "-bv").orElseThrow();
        final BudgetItem budget = budgetItems.findById(p + "-bi").orElseThrow();
        final Income income = incomes.findById(p + "-in").orElseThrow();
        final Feedback feedback = feedbacks.findById(p + "-fb").orElseThrow();

        // Then / Assert
        assertEquals(StaffPosition.USHER, staff.getPosition());
        assertTrue(staff.isVolunteer());
        assertNull(shift.getAttendedAt());
        assertEquals(T0, shift.getStartAt());
        assertEquals(12.5, zone.getX());
        assertEquals(200, zone.getCapacity());
        assertEquals(DeviceKind.PEOPLE_COUNTER, device.getKind());
        assertEquals(DeviceStatus.ONLINE, device.getStatus());
        assertEquals(VendorCategory.AV, vendor.getCategory());
        assertEquals(4.5, vendor.getRating());
        assertEquals(10_000_000L, contract.getValue());
        assertEquals(ContractStatus.SIGNED, contract.getStatus());
        assertEquals(DeliveryStatus.SCHEDULED, delivery.getStatus());
        assertNull(sponsor.getLogoUrl());
        assertEquals(SponsorTier.GOLD, sponsorship.getTier());
        assertEquals(SponsorStage.NEGOTIATING, sponsorship.getStage());
        assertFalse(benefit.isDone());
        assertEquals(T0, visit.getAt());
        assertEquals(BudgetCategory.AV, budget.getCategory());
        assertEquals(IncomeSource.SPONSOR, income.getSource());
        assertEquals(
                List.of(c.sessionId, p + "-s2"),
                feedback.getSessionRatings().stream()
                        .map(SessionRating::getSessionId)
                        .toList());
        assertEquals(
                List.of(5, 3),
                feedback.getSessionRatings().stream()
                        .map(SessionRating::getRating)
                        .toList());
    }

    @Test
    void saveReading_duplicateDeviceAndTime_throwsDataIntegrityViolation() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        readings.saveAndFlush(new Reading(c.deviceId, c.zoneId, T0, 10, null));
        em.clear();
        final String sql = "insert into reading (device_id, at, zone_id, people) values (?, ?, ?, 1)";

        // When / Act
        final DataIntegrityViolationException ex = assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbc.update(sql, c.deviceId, java.sql.Timestamp.from(T0), c.zoneId));

        // Then / Assert
        assertTrue(ex.getMessage().contains("reading_pkey"));
    }

    @Test
    void saveReading_nullPeopleAndTemperature_isAllowed() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        readings.save(new Reading(c.deviceId, c.zoneId, T0, null, null));
        readings.save(new Reading(c.deviceId, c.zoneId, T0.plusSeconds(1), null, 21.5));
        em.flush();
        em.clear();

        // When / Act
        final var rows = readings.findRows(c.eventId, null);

        // Then / Assert
        assertEquals(2, rows.size());
        assertNull(rows.get(0).getPeople());
        assertNull(rows.get(0).getTemperature());
        assertEquals(21.5, rows.get(1).getTemperature());
    }

    @Test
    void saveAppUser_unknownStaffId_throwsDataIntegrityViolation() {
        // Given / Arrange
        final String p = uid();
        seed(p);
        final AppUser orphan =
                new AppUser(p + "-u2", "N", p + "@x.test", Role.STAFF, null, null, null, p + "-none", null);

        // When / Act
        final DataIntegrityViolationException ex =
                assertThrows(DataIntegrityViolationException.class, () -> users.saveAndFlush(orphan));

        // Then / Assert
        assertTrue(ex.getMessage().contains("fk_app_user_staff"));
    }

    @Test
    void saveVendorDelivery_unknownContract_throwsDataIntegrityViolation() {
        // Given / Arrange
        final String p = uid();
        seed(p);
        final VendorDelivery orphan = new VendorDelivery(p + "-x", p + "-none", "Item", T0, DeliveryStatus.SCHEDULED);

        // When / Act
        final DataIntegrityViolationException ex =
                assertThrows(DataIntegrityViolationException.class, () -> deliveries.saveAndFlush(orphan));

        // Then / Assert
        assertTrue(ex.getMessage().contains("vendor_delivery"));
    }

    @Test
    void saveFeedback_npsOutOfRange_isRejectedByCheckConstraint() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        final Feedback bad = new Feedback(p + "-bad", c.eventId, c.attendeeId, 11, 3, "x", T0, List.of());

        // When / Act
        final DataIntegrityViolationException ex =
                assertThrows(DataIntegrityViolationException.class, () -> feedbacks.saveAndFlush(bad));

        // Then / Assert
        assertTrue(ex.getMessage().contains("nps"));
    }

    @Test
    void saveShift_endNotAfterStart_isRejectedByCheckConstraint() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        final Shift bad = new Shift(p + "-bad", c.staffId, c.zoneId, T0, T0, null);

        // When / Act
        final DataIntegrityViolationException ex =
                assertThrows(DataIntegrityViolationException.class, () -> shifts.saveAndFlush(bad));

        // Then / Assert
        assertTrue(ex.getMessage().contains("end_at"));
    }

    @Test
    void saveVendorContract_paidAboveValue_isRejectedByCheckConstraint() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        final VendorContract bad =
                new VendorContract(p + "-bad", c.eventId, c.vendorId, "t", 100L, 101L, ContractStatus.DRAFT);

        // When / Act
        final DataIntegrityViolationException ex =
                assertThrows(DataIntegrityViolationException.class, () -> contracts.saveAndFlush(bad));

        // Then / Assert
        assertTrue(ex.getMessage().contains("ck_vendor_contract_paid_le_value"));
    }

    @Test
    void findRows_filtersAreAppliedInSqlAndNullMeansAll() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        em.flush();

        // When / Act
        final var allStaff = staffRepo.findRows(c.eventId, null);
        final var ushers = staffRepo.findRows(c.eventId, StaffPosition.USHER);
        final var medics = staffRepo.findRows(c.eventId, StaffPosition.MEDIC);
        final var shiftsOfEvent = shifts.findRows(c.eventId, null, null);
        final var shiftsOfOtherStaff = shifts.findRows(null, "none", null);
        final var zoneShifts = shifts.findRows(null, null, c.zoneId);
        final var zonesOfEvent = zones.findRows(c.eventId);
        final var deviceInZone = devices.findRows(c.eventId, c.zoneId);
        final var deviceInOtherZone = devices.findRows(c.eventId, "none");
        final var avVendors = vendors.findRows(VendorCategory.AV, null);
        final var cateringVendors = vendors.findRows(VendorCategory.CATERING, null);
        final var contractsOfVendor = contracts.findRows(null, c.vendorId);
        final var deliveriesOfEvent = deliveries.findRows(c.eventId, null, null);
        final var deliveriesOfOtherContract = deliveries.findRows(null, null, "none");
        final var deliveriesOfVendor = deliveries.findRows(null, c.vendorId, c.contractId);
        final var sponsorshipsOfSponsor = sponsorships.findRows(c.eventId, c.sponsorId);
        final var benefitsOfEvent = benefits.findRows(c.eventId, null, null);
        final var benefitsOfSponsor = benefits.findRows(null, null, c.sponsorId);
        final var benefitsOfOtherSponsor = benefits.findRows(null, null, "none");
        final var visitsOfSponsor = boothVisits.findRows(c.sponsorId, null, null);
        final var budgetOfEvent = budgetItems.findRows(c.eventId);
        final var ticketIncome = incomes.findRows(c.eventId, IncomeSource.TICKET);
        final var sponsorIncome = incomes.findRows(c.eventId, IncomeSource.SPONSOR);
        final var feedbackOfAttendee = feedbacks.findRows(null, c.attendeeId);

        // Then / Assert
        assertEquals(1, allStaff.size());
        assertTrue(allStaff.get(0).isVolunteer());
        assertEquals(1, ushers.size());
        assertTrue(medics.isEmpty());
        assertEquals(1, shiftsOfEvent.size());
        assertTrue(shiftsOfOtherStaff.isEmpty());
        assertEquals(1, zoneShifts.size());
        assertEquals(1, zonesOfEvent.size());
        assertEquals(1, deviceInZone.size());
        assertTrue(deviceInOtherZone.isEmpty());
        assertTrue(avVendors.stream().anyMatch(r -> r.getId().equals(c.vendorId)));
        assertFalse(cateringVendors.stream().anyMatch(r -> r.getId().equals(c.vendorId)));
        assertEquals(1, contractsOfVendor.size());
        assertEquals(1, deliveriesOfEvent.size());
        assertTrue(deliveriesOfOtherContract.isEmpty());
        assertEquals(1, deliveriesOfVendor.size());
        assertEquals(1, sponsorshipsOfSponsor.size());
        assertEquals(1, benefitsOfEvent.size());
        assertEquals(1, benefitsOfSponsor.size());
        assertTrue(benefitsOfOtherSponsor.isEmpty());
        assertEquals(1, visitsOfSponsor.size());
        assertEquals(1, budgetOfEvent.size());
        assertTrue(ticketIncome.isEmpty());
        assertEquals(1, sponsorIncome.size());
        assertEquals(1, feedbackOfAttendee.size());
        assertEquals(1, boothVisits.countBySponsorId(c.sponsorId));
    }

    @Test
    void findSessionRatings_batchLoadsInStoredOrderAndEmptyInIsSafe() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        em.flush();
        em.clear();

        // When / Act
        final var rows = feedbacks.findSessionRatings(List.of(p + "-fb"));
        final var none = feedbacks.findSessionRatings(List.of());

        // Then / Assert
        assertEquals(
                List.of(c.sessionId, p + "-s2"),
                rows.stream().map(r -> r.getSessionId()).toList());
        assertEquals(List.of(5, 3), rows.stream().map(r -> r.getRating()).toList());
        assertTrue(none.isEmpty());
    }

    @Test
    void findForUpdateById_existingAndMissingDelivery_returnsPresentAndEmpty() {
        // Given / Arrange
        final String p = uid();
        seed(p);

        // When / Act
        final var found = deliveries.findForUpdateById(p + "-dl");
        final var missing = deliveries.findForUpdateById(p + "-none");

        // Then / Assert
        assertTrue(found.isPresent());
        assertTrue(missing.isEmpty());
    }

    @Test
    void findRows_readingsFilterByEventAndZone() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        readings.save(new Reading(c.deviceId, c.zoneId, T0, 5, null));
        em.flush();

        // When / Act
        final var inZone = readings.findRows(c.eventId, c.zoneId);
        final var otherZone = readings.findRows(c.eventId, "none");
        final var otherEvent = readings.findRows("none", null);

        // Then / Assert
        assertEquals(1, inZone.size());
        assertTrue(otherZone.isEmpty());
        assertTrue(otherEvent.isEmpty());
    }

    @Test
    void findLatestPeopleAndTemperaturePerZone_tempSensorReadsLast_eachQueryKeepsItsOwnNewest() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        zones.save(new Zone(p + "-z2", c.eventId, "Z2", 50, 0, 0, 10, 10));
        devices.save(new Device(p + "-d2", c.eventId, c.zoneId, DeviceKind.TEMP_SENSOR, DeviceStatus.ONLINE, T0));
        em.flush();
        readings.save(new Reading(c.deviceId, c.zoneId, T0, 10, null));
        readings.save(new Reading(p + "-d2", c.zoneId, T0.plusSeconds(60), null, 22.0));
        readings.save(new Reading(c.deviceId, c.zoneId, T0.plusSeconds(30), 99, null));
        em.flush();

        // When / Act
        final var people = readings.findLatestPeoplePerZone(c.eventId);
        final var temperature = readings.findLatestTemperaturePerZone(c.eventId);

        // Then / Assert
        assertEquals(1, people.size());
        assertEquals(c.zoneId, people.get(0).getZoneId());
        assertEquals(99, people.get(0).getPeople());
        assertEquals(T0.plusSeconds(30), people.get(0).getAt());
        assertEquals(1, temperature.size());
        assertEquals(22.0, temperature.get(0).getTemperature());
        assertEquals(p + "-d2", temperature.get(0).getDeviceId());
    }

    @Test
    void trimToLatest_65Readings_keepsNewest60OfThatDeviceOnly() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        devices.save(new Device(p + "-d2", c.eventId, c.zoneId, DeviceKind.PEOPLE_COUNTER, DeviceStatus.ONLINE, T0));
        em.flush();
        IntStream.range(0, 65)
                .forEach(i -> readings.save(new Reading(c.deviceId, c.zoneId, T0.plusSeconds(i), i, null)));
        IntStream.range(0, 3).forEach(i -> readings.save(new Reading(p + "-d2", c.zoneId, T0.plusSeconds(i), i, null)));
        em.flush();

        // When / Act
        final int deleted = readingWriter.trimToLatest(List.of(c.deviceId), WINDOW);
        final List<Instant> kept = jdbc
                .queryForList(
                        "select at from reading where device_id = ? order by at", java.sql.Timestamp.class, c.deviceId)
                .stream()
                .map(java.sql.Timestamp::toInstant)
                .toList();
        final Integer otherDevice =
                jdbc.queryForObject("select count(*) from reading where device_id = ?", Integer.class, p + "-d2");

        // Then / Assert
        assertEquals(5, deleted);
        assertEquals(WINDOW, kept.size());
        assertEquals(T0.plusSeconds(5), kept.get(0));
        assertEquals(T0.plusSeconds(64), kept.get(WINDOW - 1));
        assertEquals(3, otherDevice);
    }

    @Test
    void trimToLatest_fewerReadingsThanWindow_deletesNothing() {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);
        readings.save(new Reading(c.deviceId, c.zoneId, T0, 1, null));
        em.flush();

        // When / Act
        final int deleted = readingWriter.trimToLatest(List.of(c.deviceId), WINDOW);

        // Then / Assert
        assertEquals(0, deleted);
    }

    @ParameterizedTest
    @MethodSource("allEnumValues")
    void everyEnumValue_isPersistedAndReloadedFromItsColumn(Enum<?> value) {
        // Given / Arrange
        final String p = uid();
        final Ctx c = seed(p);

        // When / Act
        final Enum<?> reloaded = saveWithEnumAndReload(p, c, value);

        // Then / Assert
        assertSame(value, reloaded);
    }

    static Stream<Enum<?>> allEnumValues() {
        return Stream.of(
                        StaffPosition.values(),
                        DeviceKind.values(),
                        DeviceStatus.values(),
                        VendorCategory.values(),
                        ContractStatus.values(),
                        DeliveryStatus.values(),
                        SponsorTier.values(),
                        SponsorStage.values(),
                        BudgetCategory.values(),
                        IncomeSource.values())
                .flatMap(Arrays::stream);
    }

    private Enum<?> saveWithEnumAndReload(String p, Ctx c, Enum<?> value) {
        final String id = p + "-x";
        switch (value) {
            case StaffPosition v -> staffRepo.save(new Staff(id, c.eventId, "n", "p", v, false));
            case DeviceKind v -> devices.save(new Device(id, c.eventId, c.zoneId, v, DeviceStatus.ONLINE, T0));
            case DeviceStatus v -> devices.save(new Device(id, c.eventId, c.zoneId, DeviceKind.BEACON, v, T0));
            case VendorCategory v -> vendors.save(new Vendor(id, "n", v, "c", "p", 1));
            case ContractStatus v -> contracts.save(new VendorContract(id, c.eventId, c.vendorId, "t", 1L, 0L, v));
            case DeliveryStatus v -> deliveries.save(new VendorDelivery(id, c.contractId, "i", T0, v));
            case SponsorTier v ->
                sponsorships.save(new Sponsorship(id, c.eventId, c.sponsorId, v, 1L, SponsorStage.LEAD));
            case SponsorStage v ->
                sponsorships.save(new Sponsorship(id, c.eventId, c.sponsorId, SponsorTier.GOLD, 1L, v));
            case BudgetCategory v -> budgetItems.save(new BudgetItem(id, c.eventId, v, "n", 1L, 0L));
            case IncomeSource v -> incomes.save(new Income(id, c.eventId, v, 1L, "n"));
            default -> throw new IllegalArgumentException("Unmapped enum " + value);
        }
        em.flush();
        em.clear();
        return switch (value) {
            case StaffPosition v -> staffRepo.findById(id).orElseThrow().getPosition();
            case DeviceKind v -> devices.findById(id).orElseThrow().getKind();
            case DeviceStatus v -> devices.findById(id).orElseThrow().getStatus();
            case VendorCategory v -> vendors.findById(id).orElseThrow().getCategory();
            case ContractStatus v -> contracts.findById(id).orElseThrow().getStatus();
            case DeliveryStatus v -> deliveries.findById(id).orElseThrow().getStatus();
            case SponsorTier v -> sponsorships.findById(id).orElseThrow().getTier();
            case SponsorStage v -> sponsorships.findById(id).orElseThrow().getStage();
            case BudgetCategory v -> budgetItems.findById(id).orElseThrow().getCategory();
            case IncomeSource v -> incomes.findById(id).orElseThrow().getSource();
            default -> throw new IllegalArgumentException("Unmapped enum " + value);
        };
    }

    private static String uid() {
        return UUID.randomUUID().toString().substring(0, 8);
    }

    private Ctx seed(String p) {
        final String eventId = p + "-e";
        final String attendeeId = p + "-a";
        final String sessionId = p + "-s";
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
        sessions.save(new Session(sessionId, eventId, p + "-r", "Talk", "ai", T0, T0.plusSeconds(1800), List.of()));
        sessions.save(new Session(p + "-s2", eventId, p + "-r", "Talk2", "ai", T0, T0.plusSeconds(1800), List.of()));
        attendees.save(new Attendee(
                attendeeId,
                eventId,
                "Nguyen A",
                p + "@mail.test",
                "0900",
                null,
                Segment.VIP,
                T0,
                List.of(),
                List.of()));
        staffRepo.save(new Staff(p + "-st", eventId, "Staff A", "0901", StaffPosition.USHER, true));
        zones.save(new Zone(p + "-z", eventId, "Main hall", 200, 12.5, 20, 30, 40));
        em.flush();
        shifts.save(new Shift(p + "-sh", p + "-st", p + "-z", T0, T0.plusSeconds(3600), null));
        devices.save(new Device(p + "-d", eventId, p + "-z", DeviceKind.PEOPLE_COUNTER, DeviceStatus.ONLINE, T0));
        vendors.save(new Vendor(p + "-v", "AV Co", VendorCategory.AV, "Tran B", "0902", 4.5));
        em.flush();
        contracts.save(new VendorContract(
                p + "-c", eventId, p + "-v", "Sound", 10_000_000L, 2_000_000L, ContractStatus.SIGNED));
        em.flush();
        deliveries.save(new VendorDelivery(p + "-dl", p + "-c", "Speakers", T0, DeliveryStatus.SCHEDULED));
        sponsors.save(new Sponsor(p + "-sp", "ACME", null, "Le C"));
        em.flush();
        sponsorships.save(new Sponsorship(
                p + "-ss", eventId, p + "-sp", SponsorTier.GOLD, 50_000_000L, SponsorStage.NEGOTIATING));
        em.flush();
        benefits.save(new SponsorBenefit(p + "-sb", p + "-ss", "Logo on banner", false));
        boothVisits.save(new BoothVisit(p + "-bv", p + "-sp", attendeeId, T0));
        budgetItems.save(new BudgetItem(p + "-bi", eventId, BudgetCategory.AV, "Sound system", 8_000_000L, 0L));
        incomes.save(new Income(p + "-in", eventId, IncomeSource.SPONSOR, 50_000_000L, "ACME gold"));
        feedbacks.save(new Feedback(
                p + "-fb",
                eventId,
                attendeeId,
                9,
                5,
                "Great",
                T0,
                List.of(new SessionRating(sessionId, 5), new SessionRating(p + "-s2", 3))));
        em.flush();
        return new Ctx(
                eventId,
                attendeeId,
                sessionId,
                p + "-st",
                p + "-z",
                p + "-d",
                p + "-v",
                p + "-c",
                p + "-sp",
                p + "-ss");
    }

    private record Ctx(
            String eventId,
            String attendeeId,
            String sessionId,
            String staffId,
            String zoneId,
            String deviceId,
            String vendorId,
            String contractId,
            String sponsorId,
            String sponsorshipId) {}
}
