package vn.nhom10.smartevent.admin.dto;

import java.time.Instant;
import vn.nhom10.smartevent.admin.AuditLogFields;

/**
 * FE {@code AuditLog} ({@code src/domain/user.ts}).
 *
 * @param id entry id
 * @param userId acting user
 * @param action action label
 * @param target what the action touched
 * @param at time
 */
public record AuditLogResponse(String id, String userId, String action, String target, Instant at) {

    /**
     * Maps an entry.
     *
     * @param log entity or projection row
     * @return response
     */
    public static AuditLogResponse from(AuditLogFields log) {
        return new AuditLogResponse(log.getId(), log.getUserId(), log.getAction(), log.getTarget(), log.getAt());
    }
}
