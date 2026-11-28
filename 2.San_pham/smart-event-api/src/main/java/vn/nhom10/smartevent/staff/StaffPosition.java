package vn.nhom10.smartevent.staff;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Staff position (role on the floor). */
public enum StaffPosition implements CodedEnum {
    /** Code {@code "checkin"}. */
    CHECKIN("checkin"),
    /** Code {@code "usher"}. */
    USHER("usher"),
    /** Code {@code "tech"}. */
    TECH("tech"),
    /** Code {@code "security"}. */
    SECURITY("security"),
    /** Code {@code "medic"}. */
    MEDIC("medic"),
    /** Code {@code "coordinator"}. */
    COORDINATOR("coordinator");

    private final String code;

    StaffPosition(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "checkin"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static StaffPosition fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
