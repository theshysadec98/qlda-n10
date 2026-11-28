package vn.nhom10.smartevent.event.dto;

import jakarta.validation.constraints.NotNull;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.event.TaskStatus;

/**
 * Body of {@code PATCH /tasks/{id}/status}.
 *
 * @param status new status (lower-case code; an unknown code makes the body malformed)
 */
public record TaskStatusRequest(
        @NotNull(message = Constants.Validation.STATUS_REQUIRED)
        TaskStatus status) {}
