package vn.nhom10.smartevent.common.security;

import java.time.Clock;
import java.time.Instant;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

/** Issues signed HS256 access tokens. */
@Service
public class JwtService {

    private final JwtEncoder encoder;
    private final Clock clock;
    private final JwtProperties props;

    /**
     * Creates the service.
     *
     * @param encoder HS256 encoder
     * @param clock clock used for {@code iat}/{@code exp}
     * @param props token settings (TTL)
     */
    public JwtService(JwtEncoder encoder, Clock clock, JwtProperties props) {
        this.encoder = encoder;
        this.clock = clock;
        this.props = props;
    }

    /**
     * Issues a token for {@code user}: {@code sub} = user id plus {@code role}, {@code name} and the linked ids
     * that are present.
     *
     * @param user identity to sign
     * @param name display name
     * @return compact JWT
     */
    public String issue(CurrentUser user, String name) {
        final Instant now = clock.instant();
        final JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer(TokenClaims.ISSUER)
                .subject(user.id())
                .issuedAt(now)
                .expiresAt(now.plus(props.ttl()))
                .claim(TokenClaims.ROLE, user.role().code())
                .claim(TokenClaims.NAME, name);
        putIfPresent(claims, TokenClaims.VENDOR_ID, user.vendorId());
        putIfPresent(claims, TokenClaims.SPONSOR_ID, user.sponsorId());
        putIfPresent(claims, TokenClaims.STAFF_ID, user.staffId());
        putIfPresent(claims, TokenClaims.ATTENDEE_ID, user.attendeeId());
        final JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims.build())).getTokenValue();
    }

    private static void putIfPresent(JwtClaimsSet.Builder claims, String name, String value) {
        if (value != null) {
            claims.claim(name, value);
        }
    }
}
