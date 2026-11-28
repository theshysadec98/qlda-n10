package vn.nhom10.smartevent.checkin;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** How a ticket was scanned at the gate. */
public enum CheckInMethod implements CodedEnum {
    /** Code {@code "qr"}. */
    QR("qr"),
    /** Code {@code "nfc"}. */
    NFC("nfc"),
    /** Code {@code "manual"}. */
    MANUAL("manual");

    private final String code;

    CheckInMethod(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "qr"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static CheckInMethod fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
