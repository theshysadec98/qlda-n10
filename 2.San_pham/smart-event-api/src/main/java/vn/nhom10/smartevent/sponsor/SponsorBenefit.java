package vn.nhom10.smartevent.sponsor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/** Benefit promised to a sponsorship. */
@Entity
@Table(name = "sponsor_benefit")
public class SponsorBenefit implements SponsorBenefitFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "sponsorship_id", nullable = false)
    private String sponsorshipId;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "done", nullable = false)
    private boolean done;

    /** Required by JPA. */
    protected SponsorBenefit() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public SponsorBenefit(String id, String sponsorshipId, String title, boolean done) {
        this.id = id;
        this.sponsorshipId = sponsorshipId;
        this.title = title;
        this.done = done;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code sponsorshipId}. */
    public String getSponsorshipId() {
        return sponsorshipId;
    }

    /** Returns {@code title}. */
    public String getTitle() {
        return title;
    }

    /** Returns {@code done}. */
    public boolean isDone() {
        return done;
    }

    /** Sets {@code done}. */
    public void setDone(boolean done) {
        this.done = done;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof SponsorBenefit other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
