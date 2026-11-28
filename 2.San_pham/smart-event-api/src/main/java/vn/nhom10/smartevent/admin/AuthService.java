package vn.nhom10.smartevent.admin;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.JwtService;
import vn.nhom10.smartevent.common.security.Scope;

/** Demo login: picks a seeded user by id (no password, demo only) and issues an access token. */
@Service
public class AuthService {

    private final AppUserRepository users;
    private final JwtService jwtService;

    /**
     * Creates the service.
     *
     * @param users user repository
     * @param jwtService token issuer
     */
    public AuthService(AppUserRepository users, JwtService jwtService) {
        this.users = users;
        this.jwtService = jwtService;
    }

    /**
     * Logs in as {@code userId}.
     *
     * @param userId seeded user id, e.g. {@code u-vendor}
     * @return token and the user as the FE {@code User} type
     * @throws ApiException 404 {@code "Không tìm thấy người dùng"} if the user does not exist; 403
     *     {@code "Tài khoản chưa được liên kết hồ sơ"} if a scoped role has no linked id (see {@link Scope})
     */
    @Transactional(readOnly = true)
    public DemoLoginResponse demoLogin(String userId) {
        final AppUser user = users.findById(userId).orElseThrow(() -> ApiException.notFound(Constants.Labels.USER));
        final CurrentUser principal = principal(user);
        if (!Scope.isLinked(principal)) {
            throw new ApiException(ErrorCode.FORBIDDEN, Constants.Messages.PROFILE_NOT_LINKED);
        }
        return new DemoLoginResponse(jwtService.issue(principal, user.getName()), UserDto.from(user));
    }

    /**
     * Users a visitor can log in as (public, for the login page): only those {@link #demoLogin(String)} accepts,
     * i.e. scoped roles with a linked profile.
     *
     * @return login cards ordered by name, then id
     */
    @Transactional(readOnly = true)
    public List<DemoUserDto> demoUsers() {
        return users.findRows(null).stream()
                .filter(u -> Scope.isLinked(principal(u)))
                .map(DemoUserDto::from)
                .toList();
    }

    private static CurrentUser principal(AppUserFields user) {
        return new CurrentUser(
                user.getId(),
                user.getRole(),
                user.getVendorId(),
                user.getSponsorId(),
                user.getStaffId(),
                user.getAttendeeId());
    }
}
