package vn.nhom10.smartevent.sponsor;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Sponsorship tier. */
public enum SponsorTier implements CodedEnum {
    /** Code {@code "diamond"}. */
    DIAMOND("diamond"),
    /** Code {@code "gold"}. */
    GOLD("gold"),
    /** Code {@code "silver"}. */
    SILVER("silver");

    private final String code;

    SponsorTier(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "diamond"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static SponsorTier fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
