package vn.nhom10.smartevent.admin;

/**
 * Response of {@code POST /auth/demo-login}.
 *
 * @param token bearer access token
 * @param user logged-in user
 */
public record DemoLoginResponse(String token, UserDto user) {}
