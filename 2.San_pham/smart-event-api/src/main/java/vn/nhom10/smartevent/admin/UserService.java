package vn.nhom10.smartevent.admin;

import java.util.List;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.security.Role;

/** User directory reads (FE {@code api.users}, mock {@code users.ts}). */
@Service
@Transactional(readOnly = true)
public class UserService {

    private final AppUserRepository users;

    /**
     * Creates the service.
     *
     * @param users user repository
     */
    public UserService(AppUserRepository users) {
        this.users = users;
    }

    /**
     * Lists users.
     *
     * @param role role filter, {@code null} for all
     * @return users ordered by name, then id
     */
    public List<UserDto> list(@Nullable Role role) {
        return users.findRows(role).stream().map(UserDto::from).toList();
    }

    /**
     * Returns one user.
     *
     * @param id user id
     * @return the user
     * @throws ApiException 404 {@code "Không tìm thấy người dùng"} when unknown
     */
    public UserDto get(String id) {
        return users.findById(id).map(UserDto::from).orElseThrow(() -> ApiException.notFound(Constants.Labels.USER));
    }
}
