package vn.nhom10.smartevent.iot.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class ZoneLoadTest {

    private static ZoneLoad.Reading reading(String zoneId, String at, Integer people) {
        return new ZoneLoad.Reading(zoneId, Instant.parse(at), people);
    }

    @Test
    void of_seventyPercent_isBusy() {
        // Given / Arrange
        final int people = 70;

        // When / Act
        final ZoneLoad level = ZoneLoad.of(people, 100);

        // Then / Assert
        assertEquals(ZoneLoad.BUSY, level);
    }

    @Test
    void of_belowSeventy_isNormal() {
        // Given / Arrange
        final int people = 69;

        // When / Act
        final ZoneLoad level = ZoneLoad.of(people, 100);

        // Then / Assert
        assertEquals(ZoneLoad.NORMAL, level);
    }

    @Test
    void of_ninetyAndAbove_isOver() {
        // Given / Arrange
        final int capacity = 100;

        // When / Act
        final ZoneLoad at95 = ZoneLoad.of(95, capacity);
        final ZoneLoad at90 = ZoneLoad.of(90, capacity);

        // Then / Assert
        assertEquals(ZoneLoad.OVER, at95);
        assertEquals(ZoneLoad.OVER, at90);
    }

    @Test
    void of_zeroCapacity_overOnlyWhenSomeonePresent() {
        // Given / Arrange
        final int capacity = 0;

        // When / Act
        final ZoneLoad empty = ZoneLoad.of(0, capacity);
        final ZoneLoad occupied = ZoneLoad.of(3, capacity);

        // Then / Assert
        assertEquals(ZoneLoad.NORMAL, empty);
        assertEquals(ZoneLoad.OVER, occupied);
        assertEquals(0d, ZoneLoad.percent(3, capacity));
    }

    @Test
    void percent_isUnroundedAndCodesMatchFrontend() {
        // Given / Arrange
        final int people = 1;

        // When / Act
        final double pct = ZoneLoad.percent(people, 3);

        // Then / Assert
        assertEquals(33.333, pct, 0.001);
        assertEquals("busy", ZoneLoad.BUSY.code());
    }

    @Test
    void overloaded_usesLatestPeopleReadingPerZone() {
        // Given / Arrange
        final List<ZoneLoad.Zone> zones = List.of(new ZoneLoad.Zone("z1", 100), new ZoneLoad.Zone("z2", 100));
        final List<ZoneLoad.Reading> readings = List.of(
                reading("z1", "2026-11-23T08:00:00Z", 95),
                reading("z1", "2026-11-23T09:00:00Z", 50),
                reading("z2", "2026-11-23T08:00:00Z", 50),
                reading("z2", "2026-11-23T09:00:00Z", 92));

        // When / Act
        final List<ZoneLoad.Zone> result = ZoneLoad.overloaded(zones, readings);

        // Then / Assert
        assertEquals(List.of(new ZoneLoad.Zone("z2", 100)), result);
    }

    @Test
    void overloaded_skipsTemperatureOnlyReadingsAndZonesWithoutReadings() {
        // Given / Arrange
        final List<ZoneLoad.Zone> zones = List.of(new ZoneLoad.Zone("z1", 100), new ZoneLoad.Zone("z2", 100));
        final List<ZoneLoad.Reading> readings =
                List.of(reading("z1", "2026-11-23T08:00:00Z", 95), reading("z1", "2026-11-23T09:00:00Z", null));

        // When / Act
        final List<ZoneLoad.Zone> result = ZoneLoad.overloaded(zones, readings);
        final List<ZoneLoad.Zone> noReadings = ZoneLoad.overloaded(zones, Collections.emptyList());
        final Map<String, Integer> latest = ZoneLoad.latestPeopleByZone(readings);

        // Then / Assert
        assertEquals(List.of(new ZoneLoad.Zone("z1", 100)), result);
        assertTrue(noReadings.isEmpty());
        assertEquals(Map.of("z1", 95), latest);
    }
}
