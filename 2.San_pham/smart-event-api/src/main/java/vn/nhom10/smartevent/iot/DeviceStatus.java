package vn.nhom10.smartevent.iot;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Connectivity status of a device. */
public enum DeviceStatus implements CodedEnum {
    /** Code {@code "online"}. */
    ONLINE("online"),
    /** Code {@code "offline"}. */
    OFFLINE("offline"),
    /** Code {@code "warning"}. */
    WARNING("warning");

    private final String code;

    DeviceStatus(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }

    /**
     * Resolves the enum from its FE code.
     *
     * @param code lower-case code, e.g. {@code "online"}
     * @return matching constant
     * @throws IllegalArgumentException if the code is unknown (the code is in the message)
     */
    public static DeviceStatus fromCode(String code) {
        return CodedEnum.lookup(values(), code);
    }
}
