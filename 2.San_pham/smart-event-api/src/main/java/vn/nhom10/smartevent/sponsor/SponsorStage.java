package vn.nhom10.smartevent.sponsor;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Sponsorship pipeline stage. */
public enum SponsorStage implements CodedEnum {
    /** Code {@code "lead"}. */
    LEAD("lead"),
    /** Code {@code "negotiating"}. */
    NEGOTIATING("negotiating"),
    /** Code {@code "signed"}. */
    SIGNED("signed"),
    /** Code {@code "paid"}. */
    PAID("paid");

    private final String code;

    SponsorStage(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "lead"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static SponsorStage fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
