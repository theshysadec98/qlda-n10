package vn.nhom10.smartevent.common.security;

import org.springframework.security.access.AccessDeniedException;
import vn.nhom10.smartevent.common.Constants;

/**
 * Server-side data scoping: a caller whose role owns a linked id only ever queries its own rows, whatever
 * filter it sends; every other role keeps the requested filter.
 *
 * <p>Fails closed: a scoped role without its linked id (e.g. a vendor user with no {@code vendorId}) is
 * rejected with {@link AccessDeniedException} (403) instead of falling back to "no filter".
 *
 * <p>403 vs 404: another user's id supplied in the URL/body is rejected with 403 before any lookup; a foreign record
 * fetched by id is answered with 404 so its existence is not revealed.
 */
public final class Scope {

    private Scope() {}

    /**
     * Effective vendor filter.
     *
     * @param user caller
     * @param requested filter sent by the client (may be null)
     * @return own vendor id for vendor users, otherwise {@code requested}
     * @throws AccessDeniedException if the caller is a vendor without a linked vendor id
     */
    public static String vendorId(CurrentUser user, String requested) {
        return scoped(user, Role.VENDOR, user.vendorId(), requested);
    }

    /**
     * Effective sponsor filter.
     *
     * @param user caller
     * @param requested filter sent by the client (may be null)
     * @return own sponsor id for sponsor users, otherwise {@code requested}
     * @throws AccessDeniedException if the caller is a sponsor without a linked sponsor id
     */
    public static String sponsorId(CurrentUser user, String requested) {
        return scoped(user, Role.SPONSOR, user.sponsorId(), requested);
    }

    /**
     * Effective staff filter.
     *
     * @param user caller
     * @param requested filter sent by the client (may be null)
     * @return own staff id for staff users, otherwise {@code requested}
     * @throws AccessDeniedException if the caller is staff without a linked staff id
     */
    public static String staffId(CurrentUser user, String requested) {
        return scoped(user, Role.STAFF, user.staffId(), requested);
    }

    /**
     * Effective attendee filter.
     *
     * @param user caller
     * @param requested filter sent by the client (may be null)
     * @return own attendee id for attendee users, otherwise {@code requested}
     * @throws AccessDeniedException if the caller is an attendee without a linked attendee id
     */
    public static String attendeeId(CurrentUser user, String requested) {
        return scoped(user, Role.ATTENDEE, user.attendeeId(), requested);
    }

    /**
     * Whether the user carries the linked id its role is scoped by (always true for admin and organizer).
     *
     * @param user user to check
     * @return false for a vendor/sponsor/staff/attendee user without its linked id
     */
    public static boolean isLinked(CurrentUser user) {
        return switch (user.role()) {
            case VENDOR -> user.vendorId() != null;
            case SPONSOR -> user.sponsorId() != null;
            case STAFF -> user.staffId() != null;
            case ATTENDEE -> user.attendeeId() != null;
            case ADMIN, ORGANIZER -> true;
        };
    }

    private static String scoped(CurrentUser user, Role owner, String ownId, String requested) {
        if (user.role() != owner) {
            return requested;
        }
        if (ownId == null) {
            throw new AccessDeniedException(Constants.Messages.PROFILE_NOT_LINKED);
        }
        return ownId;
    }
}
