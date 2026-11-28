package vn.nhom10.smartevent.event;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;

/** A managed event. */
@Entity
@Table(name = "event")
public class Event implements EventFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "slug", nullable = false)
    private String slug;

    @Column(name = "venue", nullable = false)
    private String venue;

    @Column(name = "start_at", nullable = false)
    private Instant startAt;

    @Column(name = "end_at", nullable = false)
    private Instant endAt;

    @Column(name = "status", nullable = false)
    private EventStatus status;

    @Column(name = "capacity", nullable = false)
    private int capacity;

    @Column(name = "cover_url")
    private String coverUrl;

    /** Required by JPA. */
    protected Event() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Event(
            String id,
            String name,
            String slug,
            String venue,
            Instant startAt,
            Instant endAt,
            EventStatus status,
            int capacity,
            String coverUrl) {
        this.id = id;
        this.name = name;
        this.slug = slug;
        this.venue = venue;
        this.startAt = startAt;
        this.endAt = endAt;
        this.status = status;
        this.capacity = capacity;
        this.coverUrl = coverUrl;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code name}. */
    public String getName() {
        return name;
    }

    /** Sets {@code name}. */
    public void setName(String name) {
        this.name = name;
    }

    /** Returns {@code slug}. */
    public String getSlug() {
        return slug;
    }

    /** Sets {@code slug}. */
    public void setSlug(String slug) {
        this.slug = slug;
    }

    /** Returns {@code venue}. */
    public String getVenue() {
        return venue;
    }

    /** Sets {@code venue}. */
    public void setVenue(String venue) {
        this.venue = venue;
    }

    /** Returns {@code startAt}. */
    public Instant getStartAt() {
        return startAt;
    }

    /** Sets {@code startAt}. */
    public void setStartAt(Instant startAt) {
        this.startAt = startAt;
    }

    /** Returns {@code endAt}. */
    public Instant getEndAt() {
        return endAt;
    }

    /** Sets {@code endAt}. */
    public void setEndAt(Instant endAt) {
        this.endAt = endAt;
    }

    /** Returns {@code status}. */
    public EventStatus getStatus() {
        return status;
    }

    /** Sets {@code status}. */
    public void setStatus(EventStatus status) {
        this.status = status;
    }

    /** Returns {@code capacity}. */
    public int getCapacity() {
        return capacity;
    }

    /** Sets {@code capacity}. */
    public void setCapacity(int capacity) {
        this.capacity = capacity;
    }

    /** Returns {@code coverUrl}. */
    public String getCoverUrl() {
        return coverUrl;
    }

    /** Sets {@code coverUrl}. */
    public void setCoverUrl(String coverUrl) {
        this.coverUrl = coverUrl;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Event other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
