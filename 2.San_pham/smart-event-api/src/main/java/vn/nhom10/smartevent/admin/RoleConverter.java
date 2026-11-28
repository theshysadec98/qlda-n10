package vn.nhom10.smartevent.admin;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;
import vn.nhom10.smartevent.common.security.Role;

/** Stores {@link Role} as its lower-case code. */
@Converter(autoApply = true)
public class RoleConverter extends CodeEnumConverter<Role> {

    /** Creates the converter. */
    public RoleConverter() {
        super(Role::fromCode);
    }
}
