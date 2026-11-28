package vn.nhom10.smartevent.vendor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/** External vendor (supplier). */
@Entity
@Table(name = "vendor")
public class Vendor implements VendorFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "category", nullable = false)
    private VendorCategory category;

    @Column(name = "contact_name", nullable = false)
    private String contactName;

    @Column(name = "phone", nullable = false)
    private String phone;

    @Column(name = "rating", nullable = false)
    private double rating;

    /** Required by JPA. */
    protected Vendor() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Vendor(String id, String name, VendorCategory category, String contactName, String phone, double rating) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.contactName = contactName;
        this.phone = phone;
        this.rating = rating;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code name}. */
    public String getName() {
        return name;
    }

    /** Returns {@code category}. */
    public VendorCategory getCategory() {
        return category;
    }

    /** Returns {@code contactName}. */
    public String getContactName() {
        return contactName;
    }

    /** Returns {@code phone}. */
    public String getPhone() {
        return phone;
    }

    /** Returns {@code rating}. */
    public double getRating() {
        return rating;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Vendor other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
