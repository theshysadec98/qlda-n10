package vn.nhom10.smartevent.common.security;

/**
 * {@code @PreAuthorize} expressions, one per (module, action) cell of {@link Permissions} that a controller
 * guards. Controllers reference these constants instead of repeating SpEL strings; each module task adds the
 * cells it needs.
 */
public final class Policies {

    /** Any authenticated user (data every role's layout needs, e.g. the top-bar event switcher). */
    public static final String AUTHENTICATED = "isAuthenticated()";

    /** {@code events:view} (admin, organizer). */
    public static final String EVENTS_VIEW = "@perm.can(authentication, 'events', 'view')";

    /** {@code events:manage} (organizer). */
    public static final String EVENTS_MANAGE = "@perm.can(authentication, 'events', 'manage')";

    /** {@code program:view} (organizer, staff, attendee). */
    public static final String PROGRAM_VIEW = "@perm.can(authentication, 'program', 'view')";

    /** {@code program:manage} (organizer). */
    public static final String PROGRAM_MANAGE = "@perm.can(authentication, 'program', 'manage')";

    /** {@code attendees:manage} (organizer): import. */
    public static final String ATTENDEES_MANAGE = "@perm.can(authentication, 'attendees', 'manage')";

    /**
     * Attendee lists: {@code attendees:view} (organizer), {@code checkin:view} (staff: names on the check-in
     * screen) or the admin role (organizer-style analytics page). Deliberately not {@code analytics:view}: the
     * sponsor's analytics page only shows its own booth data and must not read attendee contact details.
     */
    public static final String ATTENDEES_LIST = "@perm.can(authentication, 'attendees', 'view')"
            + " or @perm.can(authentication, 'checkin', 'view')"
            + " or @perm.hasRole(authentication, 'admin')";

    /** One attendee: {@code attendees:view} or an attendee (own profile only, enforced by the service). */
    public static final String ATTENDEE_READ =
            "@perm.can(authentication, 'attendees', 'view') or @perm.hasRole(authentication, 'attendee')";

    /** Personal schedule: {@code attendees:manage} or an attendee (own schedule only, enforced by the service). */
    public static final String ATTENDEE_SCHEDULE =
            "@perm.can(authentication, 'attendees', 'manage') or @perm.hasRole(authentication, 'attendee')";

    /** {@code tickets:view} (organizer, attendee): discount codes. */
    public static final String TICKETS_VIEW = "@perm.can(authentication, 'tickets', 'view')";

    /**
     * Tickets and ticket types: {@code tickets:view} (organizer; attendee scoped to own tickets),
     * {@code checkin:view} (staff check-in screen) or the admin role (analytics). Sponsor and vendor are denied.
     */
    public static final String TICKETS_READ = "@perm.can(authentication, 'tickets', 'view')"
            + " or @perm.can(authentication, 'checkin', 'view')"
            + " or @perm.hasRole(authentication, 'admin')";

    /**
     * Orders: {@code tickets:view} (organizer; attendee scoped to own orders) or the admin role (analytics).
     * Sponsor, vendor and staff are denied.
     */
    public static final String ORDERS_READ =
            "@perm.can(authentication, 'tickets', 'view') or @perm.hasRole(authentication, 'admin')";

    /** Purchase: {@code tickets:manage} (organizer, any attendee) or an attendee (for itself only). */
    public static final String PURCHASE =
            "@perm.can(authentication, 'tickets', 'manage') or @perm.hasRole(authentication, 'attendee')";

    /** Check-in scans: {@code checkin:manage} (organizer; staff, recorded under its own staff id). */
    public static final String CHECKIN_MANAGE = "@perm.can(authentication, 'checkin', 'manage')";

    /**
     * Check-in lists: {@code checkin:view} (organizer; staff, event-wide for the check-in screen counter) or the
     * admin role (analytics page). Sponsor and vendor are denied, as for {@link #TICKETS_READ}.
     */
    public static final String CHECKINS_READ =
            "@perm.can(authentication, 'checkin', 'view') or @perm.hasRole(authentication, 'admin')";

    /** Staff, shifts and incident reports: {@code staff:view} (organizer; staff, shifts scoped to its own). */
    public static final String STAFF_VIEW = "@perm.can(authentication, 'staff', 'view')";

    /** Shift assignment: {@code staff:manage} (organizer). */
    public static final String STAFF_MANAGE = "@perm.can(authentication, 'staff', 'manage')";

    /** {@code vendors:view} (organizer, vendor): vendor directory, contracts and deliveries (vendor scoped). */
    public static final String VENDORS_VIEW = "@perm.can(authentication, 'vendors', 'view')";

    /** {@code sponsors:view} (organizer, sponsor): sponsors, sponsorships, benefits, booth visits (sponsor scoped). */
    public static final String SPONSORS_VIEW = "@perm.can(authentication, 'sponsors', 'view')";

    /** {@code sponsors:manage} (organizer): pipeline stage and benefit updates. */
    public static final String SPONSORS_MANAGE = "@perm.can(authentication, 'sponsors', 'manage')";

    /**
     * Delivery status update: {@code vendors:manage} (organizer) or the vendor role (own deliveries only, enforced
     * by the service through {@link Scope}). Admin, staff, sponsor and attendee are denied.
     */
    public static final String VENDOR_DELIVERY_UPDATE =
            "@perm.can(authentication, 'vendors', 'manage') or @perm.hasRole(authentication, 'vendor')";

    /** {@code budget:view} (organizer): budget lines and incomes. */
    public static final String BUDGET_VIEW = "@perm.can(authentication, 'budget', 'view')";

    /** {@code budget:manage} (organizer): upsert a budget line. */
    public static final String BUDGET_MANAGE = "@perm.can(authentication, 'budget', 'manage')";

    /**
     * Feedback reads: {@code feedback:view} (organizer; attendee scoped to its own) or the admin role (the analytics
     * funnel counts feedback). Sponsor, staff and vendor are denied.
     */
    public static final String FEEDBACK_READ =
            "@perm.can(authentication, 'feedback', 'view') or @perm.hasRole(authentication, 'admin')";

    /** Feedback submission: the attendee role only (always for itself). */
    public static final String FEEDBACK_SUBMIT = "@perm.hasRole(authentication, 'attendee')";

    /**
     * {@code iot:view} (admin, organizer, staff): devices, zones, readings, and ingesting readings, because the FE
     * runs the simulator for every role that may view IoT.
     */
    public static final String IOT_VIEW = "@perm.can(authentication, 'iot', 'view')";

    /** {@code admin:view} (admin): user directory and audit log. */
    public static final String ADMIN_VIEW = "@perm.can(authentication, 'admin', 'view')";

    /**
     * Simulated AI insights (forecast, staffing, feedback summary, assistant): {@code analytics:view} except the
     * sponsor, whose analytics page only shows its own booth visits and calls no AI endpoint. Admin and organizer.
     */
    public static final String AI_INSIGHTS =
            "@perm.can(authentication, 'analytics', 'view') and !@perm.hasRole(authentication, 'sponsor')";

    /**
     * Session recommendations: the attendee role only, always its own (forced through {@link Scope}); the FE shows
     * them on the attendee dashboard and program page only, so no other role needs them.
     */
    public static final String AI_RECOMMENDATIONS = "@perm.hasRole(authentication, 'attendee')";

    private Policies() {}
}
