package vn.nhom10.smartevent.admin;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.nhom10.smartevent.common.security.Role;

/** Persistence for {@link AppUser}. */
public interface AppUserRepository extends JpaRepository<AppUser, String> {

    /** Columns of a user list row. */
    interface AppUserRow extends AppUserFields {}

    /**
     * Lists users, optionally of one role.
     *
     * @param role role filter or {@code null} for all
     * @return rows ordered by name, then id
     */
    @Query("""
            select u.id as id, u.name as name, u.email as email, u.role as role, u.avatarUrl as avatarUrl,
                   u.vendorId as vendorId, u.sponsorId as sponsorId, u.staffId as staffId,
                   u.attendeeId as attendeeId
            from AppUser u
            where (:role is null or u.role = :role)
            order by u.name, u.id
            """)
    List<AppUserRow> findRows(@Param("role") Role role);

    /**
     * Finds a user by e-mail.
     *
     * @param email e-mail address
     * @return the user, if any
     */
    Optional<AppUser> findFirstByEmail(String email);
}
