package vn.nhom10.smartevent.sponsor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/** Sponsoring company. */
@Entity
@Table(name = "sponsor")
public class Sponsor implements SponsorFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "logo_url")
    private String logoUrl;

    @Column(name = "contact_name", nullable = false)
    private String contactName;

    /** Required by JPA. */
    protected Sponsor() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Sponsor(String id, String name, String logoUrl, String contactName) {
        this.id = id;
        this.name = name;
        this.logoUrl = logoUrl;
        this.contactName = contactName;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code name}. */
    public String getName() {
        return name;
    }

    /** Returns {@code logoUrl}. */
    public String getLogoUrl() {
        return logoUrl;
    }

    /** Returns {@code contactName}. */
    public String getContactName() {
        return contactName;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Sponsor other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
