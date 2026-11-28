package vn.nhom10.smartevent.common.security;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Objects;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Authenticated caller, built from a validated access token. Linked ids are {@code null} unless the role
 * owns them (e.g. only vendor users have {@code vendorId}).
 *
 * <p>Controllers receive it by declaring a {@code CurrentUser} parameter (see {@link CurrentUserResolver}).
 *
 * @param id user id ({@code sub})
 * @param role role
 * @param vendorId linked vendor id or null
 * @param sponsorId linked sponsor id or null
 * @param staffId linked staff id or null
 * @param attendeeId linked attendee id or null
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record CurrentUser(String id, Role role, String vendorId, String sponsorId, String staffId, String attendeeId) {

    /**
     * Validates the mandatory parts.
     *
     * @throws NullPointerException if {@code id} or {@code role} is null
     */
    public CurrentUser {
        Objects.requireNonNull(id, "id");
        Objects.requireNonNull(role, "role");
    }

    /**
     * Maps a validated token to the caller.
     *
     * @param jwt decoded and validated token
     * @return current user
     * @throws IllegalArgumentException if the role claim is unknown
     */
    public static CurrentUser fromJwt(Jwt jwt) {
        return new CurrentUser(
                jwt.getSubject(),
                Role.fromCode(jwt.getClaimAsString(TokenClaims.ROLE)),
                jwt.getClaimAsString(TokenClaims.VENDOR_ID),
                jwt.getClaimAsString(TokenClaims.SPONSOR_ID),
                jwt.getClaimAsString(TokenClaims.STAFF_ID),
                jwt.getClaimAsString(TokenClaims.ATTENDEE_ID));
    }
}
