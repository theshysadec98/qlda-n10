package vn.nhom10.smartevent.staff.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import vn.nhom10.smartevent.common.Constants;

/**
 * Body of {@code POST /incidents} (FE {@code IncidentInput}). The trimmed minimum length (FE incident form) and the
 * zone/event match are checked by {@code IncidentService}.
 *
 * @param eventId event
 * @param zoneId zone of the event
 * @param description what happened (trimmed before use)
 */
public record IncidentRequest(
        @NotBlank(message = Constants.Validation.EVENT_REQUIRED)
        String eventId,

        @NotBlank(message = Constants.Validation.ZONE_REQUIRED)
        String zoneId,

        @NotNull(message = Constants.Validation.INCIDENT_DESCRIPTION_TOO_SHORT)
        @Size(
                max = Constants.Limits.INCIDENT_DESCRIPTION_MAX,
                message = Constants.Validation.INCIDENT_DESCRIPTION_TOO_LONG)
        String description) {}
