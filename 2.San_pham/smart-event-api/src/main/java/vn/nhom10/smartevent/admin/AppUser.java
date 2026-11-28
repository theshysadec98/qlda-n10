package vn.nhom10.smartevent.admin;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;
import vn.nhom10.smartevent.common.security.Role;

/** Application user (demo login identity). */
@Entity
@Table(name = "app_user")
public class AppUser implements AppUserFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "email", nullable = false)
    private String email;

    @Column(name = "role", nullable = false)
    private Role role;

    @Column(name = "avatar_url")
    private String avatarUrl;

    @Column(name = "vendor_id")
    private String vendorId;

    @Column(name = "sponsor_id")
    private String sponsorId;

    @Column(name = "staff_id")
    private String staffId;

    @Column(name = "attendee_id")
    private String attendeeId;

    /** Required by JPA. */
    protected AppUser() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public AppUser(
            String id,
            String name,
            String email,
            Role role,
            String avatarUrl,
            String vendorId,
            String sponsorId,
            String staffId,
            String attendeeId) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
        this.avatarUrl = avatarUrl;
        this.vendorId = vendorId;
        this.sponsorId = sponsorId;
        this.staffId = staffId;
        this.attendeeId = attendeeId;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code name}. */
    public String getName() {
        return name;
    }

    /** Returns {@code email}. */
    public String getEmail() {
        return email;
    }

    /** Returns {@code role}. */
    public Role getRole() {
        return role;
    }

    /** Returns {@code avatarUrl}. */
    public String getAvatarUrl() {
        return avatarUrl;
    }

    /** Returns {@code vendorId}. */
    public String getVendorId() {
        return vendorId;
    }

    /** Returns {@code sponsorId}. */
    public String getSponsorId() {
        return sponsorId;
    }

    /** Returns {@code staffId}. */
    public String getStaffId() {
        return staffId;
    }

    /** Returns {@code attendeeId}. */
    public String getAttendeeId() {
        return attendeeId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof AppUser other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
