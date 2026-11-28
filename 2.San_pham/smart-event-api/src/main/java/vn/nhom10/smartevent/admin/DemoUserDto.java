package vn.nhom10.smartevent.admin;

import com.fasterxml.jackson.annotation.JsonInclude;
import vn.nhom10.smartevent.common.security.Role;

/**
 * Public login-card entry of {@code GET /auth/demo-users}: only what the login page and role switcher show (no
 * e-mail, no linked profile ids). {@code avatarUrl} is omitted when absent.
 *
 * @param id user id (passed to {@code POST /auth/demo-login})
 * @param name display name
 * @param role role (lower-case code in JSON)
 * @param avatarUrl avatar URL or null
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record DemoUserDto(String id, String name, Role role, String avatarUrl) {

    /**
     * Maps a user row.
     *
     * @param user entity or projection row
     * @return DTO
     */
    public static DemoUserDto from(AppUserFields user) {
        return new DemoUserDto(user.getId(), user.getName(), user.getRole(), user.getAvatarUrl());
    }
}
