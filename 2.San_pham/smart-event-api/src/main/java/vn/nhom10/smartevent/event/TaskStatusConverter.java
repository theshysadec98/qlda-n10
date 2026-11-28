package vn.nhom10.smartevent.event;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link TaskStatus} as its lower-case code. */
@Converter(autoApply = true)
public class TaskStatusConverter extends CodeEnumConverter<TaskStatus> {

    /** Creates the converter. */
    public TaskStatusConverter() {
        super(TaskStatus::fromCode);
    }
}
