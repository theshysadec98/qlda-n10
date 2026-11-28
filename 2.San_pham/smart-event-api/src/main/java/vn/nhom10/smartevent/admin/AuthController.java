package vn.nhom10.smartevent.admin;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.Constants;

/** Authentication endpoints (public). */
@RestController
@RequestMapping(Constants.API_PREFIX + "/auth")
public class AuthController {

    private final AuthService authService;

    /**
     * Creates the controller.
     *
     * @param authService login service
     */
    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * Public list of the demo users a visitor can log in as (id, name, role, avatar only).
     *
     * @return login cards
     */
    @GetMapping("/demo-users")
    public List<DemoUserDto> demoUsers() {
        return authService.demoUsers();
    }

    /**
     * Demo login by user id.
     *
     * @param request {@code {userId}}
     * @return {@code {token, user}}; 404 when the user does not exist, 400 when {@code userId} is blank
     */
    @PostMapping("/demo-login")
    public DemoLoginResponse demoLogin(@Valid @RequestBody DemoLoginRequest request) {
        return authService.demoLogin(request.userId());
    }

    /**
     * Body of {@code POST /auth/demo-login}.
     *
     * @param userId seeded user id
     */
    public record DemoLoginRequest(@NotBlank String userId) {}
}
