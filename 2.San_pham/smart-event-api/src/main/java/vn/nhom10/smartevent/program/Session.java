package vn.nhom10.smartevent.program;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

/** Program session held in a room. */
@Entity
@Table(name = "session")
public class Session implements SessionFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "room_id", nullable = false)
    private String roomId;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "track", nullable = false)
    private String track;

    @Column(name = "start_at", nullable = false)
    private Instant startAt;

    @Column(name = "end_at", nullable = false)
    private Instant endAt;

    @ElementCollection
    @CollectionTable(name = "session_speaker", joinColumns = @JoinColumn(name = "session_id"))
    @OrderColumn(name = "position")
    @Column(name = "speaker_id", nullable = false)
    private List<String> speakerIds = new ArrayList<>();

    /** Required by JPA. */
    protected Session() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Session(
            String id,
            String eventId,
            String roomId,
            String title,
            String track,
            Instant startAt,
            Instant endAt,
            List<String> speakerIds) {
        this.id = id;
        this.eventId = eventId;
        this.roomId = roomId;
        this.title = title;
        this.track = track;
        this.startAt = startAt;
        this.endAt = endAt;
        this.speakerIds.addAll(speakerIds);
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Sets {@code eventId}. */
    public void setEventId(String eventId) {
        this.eventId = eventId;
    }

    /** Returns {@code roomId}. */
    public String getRoomId() {
        return roomId;
    }

    /** Sets {@code roomId}. */
    public void setRoomId(String roomId) {
        this.roomId = roomId;
    }

    /** Returns {@code title}. */
    public String getTitle() {
        return title;
    }

    /** Sets {@code title}. */
    public void setTitle(String title) {
        this.title = title;
    }

    /** Returns {@code track}. */
    public String getTrack() {
        return track;
    }

    /** Sets {@code track}. */
    public void setTrack(String track) {
        this.track = track;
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

    /** Returns {@code speakerIds} as an unmodifiable view. */
    public List<String> getSpeakerIds() {
        return Collections.unmodifiableList(speakerIds);
    }

    /** Replaces the content of {@code speakerIds}, keeping the given order. */
    public void setSpeakerIds(Collection<String> speakerIds) {
        this.speakerIds.clear();
        this.speakerIds.addAll(speakerIds);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Session other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
