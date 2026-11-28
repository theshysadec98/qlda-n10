package vn.nhom10.smartevent.common.security;

import java.util.Arrays;
import java.util.Collections;
import java.util.EnumMap;
import java.util.Map;
import java.util.Optional;

/**
 * Role to module permission matrix, a copy of {@code PERMISSIONS} in the FE {@code src/lib/permissions.ts}
 * ({@code PermissionsParityTest} fails when the two drift apart).
 */
public final class Permissions {

    private static final Map<Role, Map<ModuleKey, Action>> MATRIX = buildMatrix();

    private Permissions() {}

    /**
     * Whether {@code role} may perform {@code action} on {@code module}; {@code manage} implies {@code view}.
     *
     * @param role caller role
     * @param module target module
     * @param action requested action
     * @return true when granted
     */
    public static boolean can(Role role, ModuleKey module, Action action) {
        return grant(role, module)
                .map(granted -> action == Action.VIEW || granted == Action.MANAGE)
                .orElse(false);
    }

    /**
     * Returns the raw grant of a cell.
     *
     * @param role role row
     * @param module module column
     * @return granted action, or empty when the role has no access
     */
    public static Optional<Action> grant(Role role, ModuleKey module) {
        return Optional.ofNullable(MATRIX.get(role).get(module));
    }

    private static Map<Role, Map<ModuleKey, Action>> buildMatrix() {
        final Map<Role, Map<ModuleKey, Action>> matrix = new EnumMap<>(Role.class);
        matrix.put(
                Role.ADMIN,
                grants(Map.of(
                        ModuleKey.DASHBOARD, Action.VIEW,
                        ModuleKey.EVENTS, Action.VIEW,
                        ModuleKey.IOT, Action.MANAGE,
                        ModuleKey.ANALYTICS, Action.VIEW,
                        ModuleKey.ADMIN, Action.MANAGE)));
        matrix.put(Role.ORGANIZER, organizerGrants());
        matrix.put(
                Role.STAFF,
                grants(Map.of(
                        ModuleKey.DASHBOARD, Action.VIEW,
                        ModuleKey.PROGRAM, Action.VIEW,
                        ModuleKey.CHECKIN, Action.MANAGE,
                        ModuleKey.STAFF, Action.VIEW,
                        ModuleKey.IOT, Action.VIEW)));
        matrix.put(
                Role.ATTENDEE,
                grants(Map.of(
                        ModuleKey.DASHBOARD, Action.VIEW,
                        ModuleKey.PROGRAM, Action.VIEW,
                        ModuleKey.TICKETS, Action.VIEW,
                        ModuleKey.FEEDBACK, Action.MANAGE)));
        matrix.put(
                Role.SPONSOR,
                grants(Map.of(
                        ModuleKey.DASHBOARD, Action.VIEW,
                        ModuleKey.SPONSORS, Action.VIEW,
                        ModuleKey.ANALYTICS, Action.VIEW)));
        matrix.put(Role.VENDOR, grants(Map.of(ModuleKey.DASHBOARD, Action.VIEW, ModuleKey.VENDORS, Action.VIEW)));
        return Collections.unmodifiableMap(matrix);
    }

    /** Organizer manages every module except {@code admin} (FE {@code ORGANIZER_GRANTS}). */
    private static Map<ModuleKey, Action> organizerGrants() {
        final Map<ModuleKey, Action> grants = new EnumMap<>(ModuleKey.class);
        Arrays.stream(ModuleKey.values())
                .filter(module -> module != ModuleKey.ADMIN)
                .forEach(module -> grants.put(module, Action.MANAGE));
        return Collections.unmodifiableMap(grants);
    }

    private static Map<ModuleKey, Action> grants(Map<ModuleKey, Action> cells) {
        return Collections.unmodifiableMap(new EnumMap<>(cells));
    }
}
