package vn.nhom10.smartevent.iot;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/** Floor-plan zone; x/y/w/h are percentages (0..100). */
@Entity
@Table(name = "zone")
public class Zone implements ZoneFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "capacity", nullable = false)
    private int capacity;

    @Column(name = "x", nullable = false)
    private double x;

    @Column(name = "y", nullable = false)
    private double y;

    @Column(name = "w", nullable = false)
    private double w;

    @Column(name = "h", nullable = false)
    private double h;

    /** Required by JPA. */
    protected Zone() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Zone(String id, String eventId, String name, int capacity, double x, double y, double w, double h) {
        this.id = id;
        this.eventId = eventId;
        this.name = name;
        this.capacity = capacity;
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code name}. */
    public String getName() {
        return name;
    }

    /** Returns {@code capacity}. */
    public int getCapacity() {
        return capacity;
    }

    /** Returns {@code x}. */
    public double getX() {
        return x;
    }

    /** Returns {@code y}. */
    public double getY() {
        return y;
    }

    /** Returns {@code w}. */
    public double getW() {
        return w;
    }

    /** Returns {@code h}. */
    public double getH() {
        return h;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Zone other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
