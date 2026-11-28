package vn.nhom10.smartevent.staff;

import java.util.List;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.iot.ZoneRepository;
import vn.nhom10.smartevent.staff.dto.ShiftRequest;
import vn.nhom10.smartevent.staff.dto.ShiftResponse;
import vn.nhom10.smartevent.staff.dto.StaffMapper;
import vn.nhom10.smartevent.staff.dto.StaffResponse;

/** Staff and shift reads and shift assignment (FE {@code api.staff}, mock {@code staff.ts}). */
@Service
@Transactional(readOnly = true)
public class StaffService {

    private final StaffRepository staff;
    private final ShiftRepository shifts;
    private final ZoneRepository zones;
    private final AuditService audit;
    private final IdGenerator ids;

    /**
     * Creates the service.
     *
     * @param staff staff repository
     * @param shifts shift repository
     * @param zones zone repository (shift zone must exist)
     * @param audit audit trail
     * @param ids id generator
     */
    public StaffService(
            StaffRepository staff, ShiftRepository shifts, ZoneRepository zones, AuditService audit, IdGenerator ids) {
        this.staff = staff;
        this.shifts = shifts;
        this.zones = zones;
        this.audit = audit;
        this.ids = ids;
    }

    /**
     * Lists staff members.
     *
     * @param eventId event filter, {@code null} for all
     * @return staff ordered by name, then id
     */
    public List<StaffResponse> list(@Nullable String eventId) {
        return staff.findRows(eventId, null).stream()
                .map(StaffMapper::toResponse)
                .toList();
    }

    /**
     * Returns one staff member.
     *
     * @param id staff id
     * @return the staff member
     * @throws ApiException 404 {@code "Không tìm thấy nhân sự"} when unknown
     */
    public StaffResponse get(String id) {
        return staff.findById(id)
                .map(StaffMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.STAFF));
    }

    /**
     * Lists shifts.
     *
     * @param staffId staff filter (forced to the caller's own id for staff), {@code null} for all
     * @param zoneId zone filter, {@code null} for all
     * @return shifts ordered by start, then id
     */
    public List<ShiftResponse> shifts(@Nullable String staffId, @Nullable String zoneId) {
        return shifts.findRows(null, staffId, zoneId).stream()
                .map(StaffMapper::toResponse)
                .toList();
    }

    /**
     * Creates an unattended shift, in the mock order of checks: staff exists, zone exists, end after start.
     * Overlapping shifts are allowed (the FE only warns). Audits {@code Phân công ca} (target = shift id).
     *
     * @param request shift to create
     * @param actorId acting user (audit)
     * @return the created shift
     * @throws ApiException 404 {@code "Không tìm thấy nhân sự"} / {@code "Không tìm thấy khu vực"}; 400
     *     {@code "Giờ kết thúc phải sau giờ bắt đầu"}
     */
    @Transactional
    public ShiftResponse assignShift(ShiftRequest request, String actorId) {
        if (!staff.existsById(request.staffId())) {
            throw ApiException.notFound(Constants.Labels.STAFF);
        }
        if (!zones.existsById(request.zoneId())) {
            throw ApiException.notFound(Constants.Labels.ZONE);
        }
        if (!request.endAt().isAfter(request.startAt())) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.SHIFT_END_BEFORE_START);
        }
        final Shift saved = shifts.save(new Shift(
                ids.next(Constants.IdPrefixes.SHIFT),
                request.staffId(),
                request.zoneId(),
                request.startAt(),
                request.endAt(),
                null));
        audit.record(actorId, AuditActions.SHIFT_ASSIGN, saved.getId());
        return StaffMapper.toResponse(saved);
    }
}
