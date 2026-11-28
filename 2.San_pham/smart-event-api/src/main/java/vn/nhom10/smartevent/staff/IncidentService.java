package vn.nhom10.smartevent.staff;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.admin.dto.AuditLogResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.iot.ZoneRepository;
import vn.nhom10.smartevent.staff.dto.IncidentRequest;

/**
 * Incident reports (FE {@code api.staff.reportIncident}): an incident is only an audit-log entry
 * {@code incident.report} with target {@code "<zoneId>: <description>"}, as in the mock.
 */
@Service
@Transactional(readOnly = true)
public class IncidentService {

    private final ZoneRepository zones;
    private final AuditService audit;

    /**
     * Creates the service.
     *
     * @param zones zone repository (zone must belong to the event)
     * @param audit audit trail
     */
    public IncidentService(ZoneRepository zones, AuditService audit) {
        this.zones = zones;
        this.audit = audit;
    }

    /**
     * Records an incident.
     *
     * @param request event, zone and description (trimmed; at least 10 characters, FE incident form rule)
     * @param actorId reporting user
     * @return the saved audit entry
     * @throws ApiException 400 {@code "Mô tả tối thiểu 10 ký tự"}; 404 {@code "Không tìm thấy khu vực"} when the
     *     zone is unknown or belongs to another event
     */
    @Transactional
    public AuditLogResponse report(IncidentRequest request, String actorId) {
        final String description = request.description().trim();
        if (description.length() < Constants.Limits.INCIDENT_DESCRIPTION_MIN) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.INCIDENT_DESCRIPTION_TOO_SHORT);
        }
        if (!zones.existsByIdAndEventId(request.zoneId(), request.eventId())) {
            throw ApiException.notFound(Constants.Labels.ZONE);
        }
        return AuditLogResponse.from(
                audit.record(actorId, AuditActions.INCIDENT_REPORT, request.zoneId() + ": " + description));
    }
}
