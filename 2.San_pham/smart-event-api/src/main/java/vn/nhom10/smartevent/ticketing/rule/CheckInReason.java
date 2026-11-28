package vn.nhom10.smartevent.ticketing.rule;

import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Why a check-in attempt was rejected; codes match the FE {@code CheckInFailReason}. */
public enum CheckInReason implements CodedEnum {
    /** Code {@code "empty"}. */
    EMPTY("empty", Constants.Messages.CHECKIN_EMPTY),
    /** Code {@code "not_found"}. */
    NOT_FOUND("not_found", Constants.Messages.CHECKIN_NOT_FOUND),
    /** Code {@code "wrong_event"}. */
    WRONG_EVENT("wrong_event", Constants.Messages.CHECKIN_WRONG_EVENT),
    /** Code {@code "cancelled"}. */
    CANCELLED("cancelled", Constants.Messages.CHECKIN_CANCELLED),
    /** Code {@code "already_used"}. */
    ALREADY_USED("already_used", Constants.Messages.CHECKIN_ALREADY_USED);

    private final String code;
    private final String label;

    CheckInReason(String code, String label) {
        this.code = code;
        this.label = label;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Returns the Vietnamese label shown to the operator.
     *
     * @return label
     */
    public String label() {
        return label;
    }
}
