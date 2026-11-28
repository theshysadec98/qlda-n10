package vn.nhom10.smartevent.common.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Arrays;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

class PermissionsTest {

    @Test
    void can_vendorViewBudget_isDenied() {
        // Given / Arrange
        final Role role = Role.VENDOR;

        // When / Act
        final boolean allowed = Permissions.can(role, ModuleKey.BUDGET, Action.VIEW);

        // Then / Assert
        assertFalse(allowed);
    }

    @Test
    void can_organizerManageBudget_isAllowed() {
        // Given / Arrange
        final Role role = Role.ORGANIZER;

        // When / Act
        final boolean allowed = Permissions.can(role, ModuleKey.BUDGET, Action.MANAGE);

        // Then / Assert
        assertTrue(allowed);
    }

    @Test
    void can_staffManageCheckin_isAllowed() {
        // Given / Arrange
        final Role role = Role.STAFF;

        // When / Act
        final boolean allowed = Permissions.can(role, ModuleKey.CHECKIN, Action.MANAGE);

        // Then / Assert
        assertTrue(allowed);
    }

    @Test
    void can_viewOnlyGrant_deniesManage() {
        // Given / Arrange
        final Role role = Role.ADMIN;

        // When / Act
        final boolean manage = Permissions.can(role, ModuleKey.EVENTS, Action.MANAGE);

        // Then / Assert
        assertTrue(Permissions.can(role, ModuleKey.EVENTS, Action.VIEW), "admin can view events");
        assertFalse(manage);
    }

    @ParameterizedTest
    @EnumSource(ModuleKey.class)
    void can_organizer_managesEveryModuleExceptAdmin(ModuleKey module) {
        // Given / Arrange
        final boolean expected = module != ModuleKey.ADMIN;

        // When / Act
        final boolean allowed = Permissions.can(Role.ORGANIZER, module, Action.MANAGE);

        // Then / Assert
        assertEquals(expected, allowed);
    }

    @Test
    void moduleKeys_matchFrontendCodesInSidebarOrder() {
        // Given / Arrange
        final String expected =
                "dashboard,events,program,attendees,tickets,checkin,staff,vendors,sponsors,budget,feedback,iot,analytics,admin";

        // When / Act
        final String codes = String.join(
                ",", Arrays.stream(ModuleKey.values()).map(ModuleKey::code).toList());

        // Then / Assert
        assertEquals(expected, codes);
    }
}
