package vn.nhom10.smartevent.admin;

import java.time.Clock;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.id.IdGenerator;

/**
 * Appends audit-trail entries for API mutations. Module services call it one way (it depends on no module
 * service), inside their own transaction, so the entry commits or rolls back together with the change.
 */
@Service
public class AuditService {

    private final AuditLogRepository auditLogs;
    private final IdGenerator ids;
    private final Clock clock;

    /**
     * Creates the service.
     *
     * @param auditLogs audit-log repository
     * @param ids id generator
     * @param clock business clock giving the entry time
     */
    public AuditService(AuditLogRepository auditLogs, IdGenerator ids, Clock clock) {
        this.auditLogs = auditLogs;
        this.ids = ids;
        this.clock = clock;
    }

    /**
     * Records that {@code actorId} performed {@code action} on {@code target} now.
     *
     * @param actorId acting user id (from the JWT, never from the request body)
     * @param action action code from {@link AuditActions}
     * @param target what the action touched (id or name, per action)
     * @return the saved entry
     */
    @Transactional
    public AuditLog record(String actorId, String action, String target) {
        final Instant now = clock.instant();
        return auditLogs.save(new AuditLog(ids.next(Constants.IdPrefixes.AUDIT_LOG), actorId, action, target, now));
    }
}
