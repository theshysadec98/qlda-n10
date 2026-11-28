package vn.nhom10.smartevent.common.security;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Application modules, in FE sidebar order ({@code MODULE_KEYS} of {@code src/lib/permissions.ts}). */
public enum ModuleKey implements CodedEnum {
    /** {@code "dashboard"}. */
    DASHBOARD("dashboard"),
    /** {@code "events"}. */
    EVENTS("events"),
    /** {@code "program"}. */
    PROGRAM("program"),
    /** {@code "attendees"}. */
    ATTENDEES("attendees"),
    /** {@code "tickets"}. */
    TICKETS("tickets"),
    /** {@code "checkin"}. */
    CHECKIN("checkin"),
    /** {@code "staff"}. */
    STAFF("staff"),
    /** {@code "vendors"}. */
    VENDORS("vendors"),
    /** {@code "sponsors"}. */
    SPONSORS("sponsors"),
    /** {@code "budget"}. */
    BUDGET("budget"),
    /** {@code "feedback"}. */
    FEEDBACK("feedback"),
    /** {@code "iot"}. */
    IOT("iot"),
    /** {@code "analytics"}. */
    ANALYTICS("analytics"),
    /** {@code "admin"}. */
    ADMIN("admin");

    private final String code;

    ModuleKey(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case module key, e.g. {@code "budget"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown
     */
    public static ModuleKey fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
