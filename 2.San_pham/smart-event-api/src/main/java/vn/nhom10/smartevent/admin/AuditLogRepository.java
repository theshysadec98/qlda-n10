package vn.nhom10.smartevent.admin;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link AuditLog}. */
public interface AuditLogRepository extends JpaRepository<AuditLog, String> {

    /** Columns of an audit-log list row. */
    interface AuditLogRow extends AuditLogFields {}

    /**
     * Lists audit entries newest first.
     *
     * @param userId user filter or {@code null} for all
     * @param pageable page request carrying the limit (ordering is fixed in the query)
     * @return rows ordered by time descending, then by insertion order descending
     */
    @Query("""
            select l.id as id, l.userId as userId, l.action as action, l.target as target, l.at as at
            from AuditLog l
            where (:userId is null or l.userId = :userId)
            order by l.at desc, l.seq desc
            """)
    List<AuditLogRow> findRows(@Param("userId") String userId, Pageable pageable);
}
