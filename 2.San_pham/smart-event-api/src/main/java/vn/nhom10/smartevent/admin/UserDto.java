package vn.nhom10.smartevent.admin;

import com.fasterxml.jackson.annotation.JsonInclude;
import vn.nhom10.smartevent.common.security.Role;

/**
 * FE {@code User} ({@code src/domain/user.ts}); optional fields are omitted when absent because the FE
 * schema accepts a missing key but not {@code null}.
 *
 * @param id user id
 * @param name display name
 * @param email e-mail
 * @param role role (lower-case code in JSON)
 * @param avatarUrl avatar URL or null
 * @param vendorId linked vendor id or null
 * @param sponsorId linked sponsor id or null
 * @param staffId linked staff id or null
 * @param attendeeId linked attendee id or null
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record UserDto(
        String id,
        String name,
        String email,
        Role role,
        String avatarUrl,
        String vendorId,
        String sponsorId,
        String staffId,
        String attendeeId) {

    /**
     * Maps an entity.
     *
     * @param user entity or projection row
     * @return DTO
     */
    public static UserDto from(AppUserFields user) {
        return new UserDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getAvatarUrl(),
                user.getVendorId(),
                user.getSponsorId(),
                user.getStaffId(),
                user.getAttendeeId());
    }
}
