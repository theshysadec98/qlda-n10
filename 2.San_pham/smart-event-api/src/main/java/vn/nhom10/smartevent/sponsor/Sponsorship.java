package vn.nhom10.smartevent.sponsor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/** Sponsorship of an event by a sponsor; amount in VND. */
@Entity
@Table(name = "sponsorship")
public class Sponsorship implements SponsorshipFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "sponsor_id", nullable = false)
    private String sponsorId;

    @Column(name = "tier", nullable = false)
    private SponsorTier tier;

    @Column(name = "amount", nullable = false)
    private long amount;

    @Column(name = "stage", nullable = false)
    private SponsorStage stage;

    /** Required by JPA. */
    protected Sponsorship() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Sponsorship(String id, String eventId, String sponsorId, SponsorTier tier, long amount, SponsorStage stage) {
        this.id = id;
        this.eventId = eventId;
        this.sponsorId = sponsorId;
        this.tier = tier;
        this.amount = amount;
        this.stage = stage;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code sponsorId}. */
    public String getSponsorId() {
        return sponsorId;
    }

    /** Returns {@code tier}. */
    public SponsorTier getTier() {
        return tier;
    }

    /** Returns {@code amount}. */
    public long getAmount() {
        return amount;
    }

    /** Returns {@code stage}. */
    public SponsorStage getStage() {
        return stage;
    }

    /** Sets {@code stage}. */
    public void setStage(SponsorStage stage) {
        this.stage = stage;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Sponsorship other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
