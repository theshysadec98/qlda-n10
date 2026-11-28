package vn.nhom10.smartevent.admin;

import java.util.Collections;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.dto.AuditLogResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;

/** Audit-log reads (FE {@code api.audit}, mock {@code audit.ts}); writes go through {@link AuditService}. */
@Service
@Transactional(readOnly = true)
public class AuditLogQueryService {

    private final AuditLogRepository auditLogs;

    /**
     * Creates the service.
     *
     * @param auditLogs audit-log repository
     */
    public AuditLogQueryService(AuditLogRepository auditLogs) {
        this.auditLogs = auditLogs;
    }

    /**
     * Lists audit entries, newest first; entries with the same time come in reverse insertion order.
     *
     * @param userId acting-user filter, {@code null} for all
     * @param limit maximum number of entries; {@code null} or above {@value Constants.Limits#AUDIT_LIST_MAX} is capped at that; {@code 0} gives an empty list
     * @return entries, newest first
     * @throws ApiException 400 {@code "Giới hạn không được âm"} for a negative limit
     */
    public List<AuditLogResponse> list(@Nullable String userId, @Nullable Integer limit) {
        if (limit != null && limit < 0) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.LIMIT_NEGATIVE);
        }
        if (limit != null && limit == 0) {
            return Collections.emptyList();
        }
        final int size =
                limit == null ? Constants.Limits.AUDIT_LIST_MAX : Math.min(limit, Constants.Limits.AUDIT_LIST_MAX);
        final Pageable page = PageRequest.of(0, size);
        return auditLogs.findRows(userId, page).stream()
                .map(AuditLogResponse::from)
                .toList();
    }

    /**
     * Returns one audit entry.
     *
     * @param id entry id
     * @return the entry
     * @throws ApiException 404 {@code "Không tìm thấy nhật ký"} when unknown
     */
    public AuditLogResponse get(String id) {
        return auditLogs
                .findById(id)
                .map(AuditLogResponse::from)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.AUDIT_LOG));
    }
}
