package vn.nhom10.smartevent.iot;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;

/** One sensor measurement; {@code people} / {@code temperature} are set depending on the device kind. */
@Entity
@Table(name = "reading")
@IdClass(ReadingId.class)
public class Reading {

    @Id
    @Column(name = "device_id")
    private String deviceId;

    @Id
    @Column(name = "at")
    private Instant at;

    @Column(name = "zone_id", nullable = false)
    private String zoneId;

    @Column(name = "people")
    private Integer people;

    @Column(name = "temperature")
    private Double temperature;

    /** Required by JPA. */
    protected Reading() {}

    /**
     * Creates the entity with every field.
     *
     * @param deviceId producing device
     * @param zoneId zone of the device
     * @param at measurement time
     * @param people people count, or {@code null} when the device does not measure it
     * @param temperature temperature in Celsius, or {@code null} when not measured
     */
    public Reading(String deviceId, String zoneId, Instant at, Integer people, Double temperature) {
        this.deviceId = deviceId;
        this.zoneId = zoneId;
        this.at = at;
        this.people = people;
        this.temperature = temperature;
    }

    /** Returns {@code deviceId}. */
    public String getDeviceId() {
        return deviceId;
    }

    /** Returns {@code zoneId}. */
    public String getZoneId() {
        return zoneId;
    }

    /** Returns {@code at}. */
    public Instant getAt() {
        return at;
    }

    /** Returns {@code people}, may be {@code null}. */
    public Integer getPeople() {
        return people;
    }

    /** Returns {@code temperature}, may be {@code null}. */
    public Double getTemperature() {
        return temperature;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Reading other)) {
            return false;
        }
        return deviceId != null && deviceId.equals(other.deviceId) && Objects.equals(at, other.at);
    }

    @Override
    public int hashCode() {
        return Objects.hash(deviceId, at);
    }
}
