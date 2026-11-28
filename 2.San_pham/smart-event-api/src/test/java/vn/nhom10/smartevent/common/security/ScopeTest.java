package vn.nhom10.smartevent.common.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import vn.nhom10.smartevent.common.Constants;

class ScopeTest {

    private static final CurrentUser VENDOR = new CurrentUser("u-vendor", Role.VENDOR, "v-01", null, null, null);
    private static final CurrentUser SPONSOR = new CurrentUser("u-sponsor", Role.SPONSOR, null, "spn-01", null, null);
    private static final CurrentUser STAFF = new CurrentUser("u-staff", Role.STAFF, null, null, "st-e1-01", null);
    private static final CurrentUser ATTENDEE =
            new CurrentUser("u-attendee", Role.ATTENDEE, null, null, null, "att-demo");
    private static final CurrentUser ORGANIZER = new CurrentUser("u-organizer", Role.ORGANIZER, null, null, null, null);

    @Test
    void vendorId_vendorAskingForAnotherVendor_getsOwnId() {
        // Given / Arrange
        final String requested = "v-02";

        // When / Act
        final String scoped = Scope.vendorId(VENDOR, requested);

        // Then / Assert
        assertEquals("v-01", scoped);
    }

    @Test
    void vendorId_vendorWithoutFilter_getsOwnId() {
        // Given / Arrange
        final String requested = null;

        // When / Act
        final String scoped = Scope.vendorId(VENDOR, requested);

        // Then / Assert
        assertEquals("v-01", scoped);
    }

    @Test
    void vendorId_organizer_keepsRequestedFilter() {
        // Given / Arrange
        final String requested = "v-02";

        // When / Act
        final String scoped = Scope.vendorId(ORGANIZER, requested);

        // Then / Assert
        assertEquals("v-02", scoped);
    }

    @Test
    void vendorId_organizerWithoutFilter_staysUnfiltered() {
        // Given / Arrange
        final String requested = null;

        // When / Act
        final String scoped = Scope.vendorId(ORGANIZER, requested);

        // Then / Assert
        assertNull(scoped);
    }

    @Test
    void sponsorId_sponsor_getsOwnId() {
        // Given / Arrange
        final String requested = "spn-09";

        // When / Act
        final String scoped = Scope.sponsorId(SPONSOR, requested);

        // Then / Assert
        assertEquals("spn-01", scoped);
    }

    @Test
    void staffId_staff_getsOwnId() {
        // Given / Arrange
        final String requested = "st-e1-09";

        // When / Act
        final String scoped = Scope.staffId(STAFF, requested);

        // Then / Assert
        assertEquals("st-e1-01", scoped);
    }

    @Test
    void attendeeId_attendee_getsOwnId() {
        // Given / Arrange
        final String requested = "att-0001";

        // When / Act
        final String scoped = Scope.attendeeId(ATTENDEE, requested);

        // Then / Assert
        assertEquals("att-demo", scoped);
    }

    @Test
    void attendeeId_vendor_keepsRequestedFilter() {
        // Given / Arrange
        final String requested = "att-0001";

        // When / Act
        final String scoped = Scope.attendeeId(VENDOR, requested);

        // Then / Assert
        assertEquals("att-0001", scoped);
    }

    @Test
    void sponsorId_sponsorWithoutFilter_getsOwnId() {
        // Given / Arrange
        final String requested = null;

        // When / Act
        final String scoped = Scope.sponsorId(SPONSOR, requested);

        // Then / Assert
        assertEquals("spn-01", scoped);
    }

    @Test
    void staffId_staffWithoutFilter_getsOwnId() {
        // Given / Arrange
        final String requested = null;

        // When / Act
        final String scoped = Scope.staffId(STAFF, requested);

        // Then / Assert
        assertEquals("st-e1-01", scoped);
    }

    @Test
    void attendeeId_attendeeWithoutFilter_getsOwnId() {
        // Given / Arrange
        final String requested = null;

        // When / Act
        final String scoped = Scope.attendeeId(ATTENDEE, requested);

        // Then / Assert
        assertEquals("att-demo", scoped);
    }

    @Test
    void vendorId_vendorWithoutLinkedId_throwsAccessDenied() {
        // Given / Arrange
        final CurrentUser unlinked = new CurrentUser("u-x", Role.VENDOR, null, null, null, null);

        // When / Act
        final AccessDeniedException ex =
                assertThrows(AccessDeniedException.class, () -> Scope.vendorId(unlinked, "v-02"));

        // Then / Assert
        assertEquals(Constants.Messages.PROFILE_NOT_LINKED, ex.getMessage());
    }

    @Test
    void sponsorId_sponsorWithoutLinkedId_throwsAccessDenied() {
        // Given / Arrange
        final CurrentUser unlinked = new CurrentUser("u-x", Role.SPONSOR, null, null, null, null);

        // When / Act
        final AccessDeniedException ex =
                assertThrows(AccessDeniedException.class, () -> Scope.sponsorId(unlinked, null));

        // Then / Assert
        assertEquals(Constants.Messages.PROFILE_NOT_LINKED, ex.getMessage());
    }

    @Test
    void staffId_staffWithoutLinkedId_throwsAccessDenied() {
        // Given / Arrange
        final CurrentUser unlinked = new CurrentUser("u-x", Role.STAFF, null, null, null, null);

        // When / Act
        final AccessDeniedException ex = assertThrows(AccessDeniedException.class, () -> Scope.staffId(unlinked, null));

        // Then / Assert
        assertEquals(Constants.Messages.PROFILE_NOT_LINKED, ex.getMessage());
    }

    @Test
    void attendeeId_attendeeWithoutLinkedId_throwsAccessDenied() {
        // Given / Arrange
        final CurrentUser unlinked = new CurrentUser("u-x", Role.ATTENDEE, null, null, null, null);

        // When / Act
        final AccessDeniedException ex =
                assertThrows(AccessDeniedException.class, () -> Scope.attendeeId(unlinked, null));

        // Then / Assert
        assertEquals(Constants.Messages.PROFILE_NOT_LINKED, ex.getMessage());
    }

    @Test
    void isLinked_unlinkedVendor_isFalse() {
        // Given / Arrange
        final CurrentUser unlinked = new CurrentUser("u-x", Role.VENDOR, null, "spn-01", null, null);

        // When / Act
        final boolean linked = Scope.isLinked(unlinked);

        // Then / Assert
        assertFalse(linked);
    }

    @Test
    void isLinked_organizerWithoutIds_isTrue() {
        // Given / Arrange
        final CurrentUser organizer = ORGANIZER;

        // When / Act
        final boolean linked = Scope.isLinked(organizer);

        // Then / Assert
        assertTrue(linked);
    }
}
