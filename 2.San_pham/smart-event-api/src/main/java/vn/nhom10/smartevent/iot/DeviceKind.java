package vn.nhom10.smartevent.iot;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Kind of IoT device. */
public enum DeviceKind implements CodedEnum {
    /** Code {@code "people_counter"}. */
    PEOPLE_COUNTER("people_counter"),
    /** Code {@code "temp_sensor"}. */
    TEMP_SENSOR("temp_sensor"),
    /** Code {@code "nfc_gate"}. */
    NFC_GATE("nfc_gate"),
    /** Code {@code "beacon"}. */
    BEACON("beacon");

    private final String code;

    DeviceKind(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "people_counter"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static DeviceKind fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
