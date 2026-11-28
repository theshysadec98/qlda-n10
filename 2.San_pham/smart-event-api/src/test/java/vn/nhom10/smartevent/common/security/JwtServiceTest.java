package vn.nhom10.smartevent.common.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidationException;
import vn.nhom10.smartevent.common.time.DateRanges;

class JwtServiceTest {

    private static final Instant NOW = Instant.parse("2027-03-05T04:00:00Z");
    private static final String SECRET = "unit-test-only-secret-0123456789abcdef";
    private static final JwtProperties PROPS = new JwtProperties(SECRET, Duration.ofHours(12));
    private static final CurrentUser VENDOR = new CurrentUser("u-vendor", Role.VENDOR, "v-01", null, null, null);

    private final JwtConfig config = new JwtConfig();
    private final JwtService service =
            new JwtService(config.jwtEncoder(PROPS), Clock.fixed(NOW, DateRanges.ZONE), PROPS);

    @Test
    void issue_vendor_carriesSubjectRoleNameAndVendorIdOnly() {
        // Given / Arrange
        final JwtDecoder decoder = config.jwtDecoder(PROPS, Clock.fixed(NOW, DateRanges.ZONE));

        // When / Act
        final Jwt jwt = decoder.decode(service.issue(VENDOR, "Vũ Thanh Tùng"));

        // Then / Assert
        assertEquals("u-vendor", jwt.getSubject());
        assertEquals("vendor", jwt.getClaimAsString(TokenClaims.ROLE));
        assertEquals("Vũ Thanh Tùng", jwt.getClaimAsString(TokenClaims.NAME));
        assertEquals("v-01", jwt.getClaimAsString(TokenClaims.VENDOR_ID));
        assertFalse(jwt.hasClaim(TokenClaims.SPONSOR_ID));
        assertFalse(jwt.hasClaim(TokenClaims.STAFF_ID));
        assertFalse(jwt.hasClaim(TokenClaims.ATTENDEE_ID));
        assertEquals("HS256", jwt.getHeaders().get("alg"));
    }

    @Test
    void issue_expiresAfterConfiguredTtl() {
        // Given / Arrange
        final JwtDecoder decoder = config.jwtDecoder(PROPS, Clock.fixed(NOW, DateRanges.ZONE));

        // When / Act
        final Jwt jwt = decoder.decode(service.issue(VENDOR, "n"));

        // Then / Assert
        assertEquals(NOW, jwt.getIssuedAt());
        assertEquals(NOW.plus(Duration.ofHours(12)), jwt.getExpiresAt());
    }

    @Test
    void decode_afterTtl_isRejected() {
        // Given / Arrange
        final String token = service.issue(VENDOR, "n");
        final Clock later = Clock.fixed(NOW.plus(Duration.ofHours(13)), DateRanges.ZONE);
        final JwtDecoder decoder = config.jwtDecoder(PROPS, later);

        // When / Act
        final JwtValidationException thrown = assertThrows(JwtValidationException.class, () -> decoder.decode(token));

        // Then / Assert
        assertTrue(thrown.getMessage().contains("expired"), thrown.getMessage());
    }

    @Test
    void currentUserFromJwt_roundTripsLinkedIds() {
        // Given / Arrange
        final JwtDecoder decoder = config.jwtDecoder(PROPS, Clock.fixed(NOW, DateRanges.ZONE));
        final Jwt jwt = decoder.decode(service.issue(VENDOR, "n"));

        // When / Act
        final CurrentUser user = CurrentUser.fromJwt(jwt);

        // Then / Assert
        assertEquals(VENDOR, user);
    }

    @Test
    void jwtProperties_shortSecret_failsFast() {
        // Given / Arrange
        final String shortSecret = "too-short";

        // When / Act
        final IllegalArgumentException thrown = assertThrows(
                IllegalArgumentException.class, () -> new JwtProperties(shortSecret, Duration.ofHours(12)));

        // Then / Assert
        assertTrue(thrown.getMessage().contains("smartevent.jwt.secret"));
    }

    @Test
    void jwtProperties_missingSecret_failsFast() {
        // Given / Arrange
        final String missing = null;

        // When / Act
        final IllegalArgumentException thrown =
                assertThrows(IllegalArgumentException.class, () -> new JwtProperties(missing, null));

        // Then / Assert
        assertTrue(thrown.getMessage().contains("smartevent.jwt.secret"));
    }

    @Test
    void jwtProperties_missingTtl_defaultsToTwelveHours() {
        // Given / Arrange
        final Duration ttl = null;

        // When / Act
        final JwtProperties props = new JwtProperties(SECRET, ttl);

        // Then / Assert
        assertEquals(Duration.ofHours(12), props.ttl());
    }
}
