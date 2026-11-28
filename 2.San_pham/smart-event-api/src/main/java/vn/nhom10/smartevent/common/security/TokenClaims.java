package vn.nhom10.smartevent.common.security;

/** Names of the custom claims in SmartEvent access tokens ({@code sub} carries the user id). */
public final class TokenClaims {

    /** Role code, e.g. {@code "vendor"}. */
    public static final String ROLE = "role";

    /** Display name of the user. */
    public static final String NAME = "name";

    /** Linked vendor id (vendor users only). */
    public static final String VENDOR_ID = "vendorId";

    /** Linked sponsor id (sponsor users only). */
    public static final String SPONSOR_ID = "sponsorId";

    /** Linked staff id (staff users only). */
    public static final String STAFF_ID = "staffId";

    /** Linked attendee id (attendee users only). */
    public static final String ATTENDEE_ID = "attendeeId";

    /** Issuer written into, and required on, every token. */
    public static final String ISSUER = "smart-event-api";

    private TokenClaims() {}
}
