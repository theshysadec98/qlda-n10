package vn.nhom10.smartevent.support;

import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.JwtService;
import vn.nhom10.smartevent.common.security.Role;

/** Demo-seed identities and a helper that signs real JWTs for MockMvc requests. */
public final class TestUsers {

    /** {@code u-admin}. */
    public static final CurrentUser ADMIN = new CurrentUser("u-admin", Role.ADMIN, null, null, null, null);

    /** {@code u-organizer}. */
    public static final CurrentUser ORGANIZER = new CurrentUser("u-organizer", Role.ORGANIZER, null, null, null, null);

    /** {@code u-staff} linked to staff {@code st-e1-01}. */
    public static final CurrentUser STAFF = new CurrentUser("u-staff", Role.STAFF, null, null, "st-e1-01", null);

    /** {@code u-attendee} linked to attendee {@code att-demo}. */
    public static final CurrentUser ATTENDEE =
            new CurrentUser("u-attendee", Role.ATTENDEE, null, null, null, "att-demo");

    /** {@code u-sponsor} linked to sponsor {@code spn-01}. */
    public static final CurrentUser SPONSOR = new CurrentUser("u-sponsor", Role.SPONSOR, null, "spn-01", null, null);

    /** {@code u-vendor} linked to vendor {@code v-01}. */
    public static final CurrentUser VENDOR = new CurrentUser("u-vendor", Role.VENDOR, "v-01", null, null, null);

    private TestUsers() {}

    /**
     * Adds {@code Authorization: Bearer <token>} signed by the application's {@link JwtService}.
     *
     * @param jwtService application token issuer
     * @param user identity to sign
     * @return request post-processor
     */
    public static RequestPostProcessor bearer(JwtService jwtService, CurrentUser user) {
        return bearerToken(jwtService.issue(user, user.id()));
    }

    /**
     * Adds {@code Authorization: Bearer <token>} with a raw token.
     *
     * @param token compact JWT (or garbage, for negative tests)
     * @return request post-processor
     */
    public static RequestPostProcessor bearerToken(String token) {
        return request -> {
            request.addHeader(HttpHeaders.AUTHORIZATION, "Bearer " + token);
            return request;
        };
    }
}
