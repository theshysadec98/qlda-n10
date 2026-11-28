package vn.nhom10.smartevent.common.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

class PermissionCheckerTest {

    private final PermissionChecker perm = new PermissionChecker();

    @Test
    void can_vendorViewBudget_isDenied() {
        // Given / Arrange
        final Authentication auth = tokenFor("vendor");

        // When / Act
        final boolean allowed = perm.can(auth, "budget", "view");

        // Then / Assert
        assertFalse(allowed);
    }

    @Test
    void can_organizerManageBudget_isAllowed() {
        // Given / Arrange
        final Authentication auth = tokenFor("organizer");

        // When / Act
        final boolean allowed = perm.can(auth, "budget", "manage");

        // Then / Assert
        assertTrue(allowed);
    }

    @Test
    void can_unknownRoleClaim_isDenied() {
        // Given / Arrange
        final Authentication auth = tokenFor("root");

        // When / Act
        final boolean allowed = perm.can(auth, "dashboard", "view");

        // Then / Assert
        assertFalse(allowed);
    }

    @Test
    void can_nonJwtAuthentication_isDenied() {
        // Given / Arrange
        final Authentication auth = new TestingAuthenticationToken("someone", "pw");

        // When / Act
        final boolean allowed = perm.can(auth, "dashboard", "view");

        // Then / Assert
        assertFalse(allowed);
    }

    @Test
    void can_unknownModuleInExpression_throwsIllegalArgument() {
        // Given / Arrange
        final Authentication auth = tokenFor("organizer");

        // When / Act
        final IllegalArgumentException thrown =
                assertThrows(IllegalArgumentException.class, () -> perm.can(auth, "budgets", "manage"));

        // Then / Assert
        assertTrue(thrown.getMessage().contains("budgets"));
    }

    @Test
    void hasRole_attendeeTokenAskedForAttendee_isTrue() {
        // Given / Arrange
        final Authentication auth = tokenFor("attendee");

        // When / Act
        final boolean matches = perm.hasRole(auth, "attendee");

        // Then / Assert
        assertTrue(matches);
    }

    @Test
    void hasRole_organizerTokenAskedForAttendee_isFalse() {
        // Given / Arrange
        final Authentication auth = tokenFor("organizer");

        // When / Act
        final boolean matches = perm.hasRole(auth, "attendee");

        // Then / Assert
        assertFalse(matches);
    }

    @Test
    void hasRole_nonJwtAuthentication_isFalse() {
        // Given / Arrange
        final Authentication auth = new TestingAuthenticationToken("someone", "pw");

        // When / Act
        final boolean matches = perm.hasRole(auth, "attendee");

        // Then / Assert
        assertFalse(matches);
    }

    @Test
    void hasRole_unknownRoleInExpression_throwsIllegalArgument() {
        // Given / Arrange
        final Authentication auth = tokenFor("attendee");

        // When / Act
        final IllegalArgumentException thrown =
                assertThrows(IllegalArgumentException.class, () -> perm.hasRole(auth, "attendees"));

        // Then / Assert
        assertTrue(thrown.getMessage().contains("attendees"));
    }

    private static Authentication tokenFor(String role) {
        final Jwt jwt = Jwt.withTokenValue("t")
                .header("alg", "HS256")
                .subject("u-" + role)
                .claim(TokenClaims.ROLE, role)
                .issuedAt(Instant.parse("2027-03-05T04:00:00Z"))
                .build();
        return new JwtAuthenticationToken(jwt);
    }
}
